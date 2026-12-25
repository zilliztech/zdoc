#!/usr/bin/env python3
"""Extract the zilliz-sdk API skeleton (reflection + AST hybrid).

cloud-sdk lane extractor, design/13 §5.3 + design/15 §5.1. The combination
mirrors the upstream generator (vdc/zilliz-cloud-sdk/tools/generate_docs.py):
reflection reads signatures / docstrings / defaults / pagination metadata, an
AST pass reads the HTTP triples inside `_call(...)` / `_call_region_raw(...)`.
Plane/method/path may be string literals or statically resolvable string
constants (module-level assignments and imported names). The package under
extraction is never installed; it is imported from the pinned source tree with
only `requests` on sys.path (extras are lazy upstream, proven by the clean-venv
import invariant).

The output is the committed skeleton baseline: description-free, deterministic
(no wall-clock), sorted by (plane, mount). Hand-edits are forbidden — a stale
skeleton is a refresh concern, never a manual edit (CLI/terraform lane
invariant).

Fail-closed invariants:
- every non-iter public method of a `_generated` module must carry an HTTP
  triple, otherwise upstream refactored the call convention and this extractor
  is stale (exit 2);
- the top-level client must resolve to the expected set of service mounts
  (--expect-mounts, comma-separated) so a missing import or renamed property
  cannot pass silently.

Usage:
  python3 extract_sdk_skeleton.py \
    --source /path/to/vdc/zilliz-cloud-sdk \
    --tag zilliz-sdk-v0.1.2 --commit <peeled sha> \
    --out skeleton.json \
    [--expect-mounts acl,billing,...]
"""

from __future__ import annotations

import argparse
import ast
import functools
import inspect
import json
import re
import sys
import tomllib
from pathlib import Path
from typing import Any

PLANE_ORDER = {"global": 0, "region": 1, "data": 2}
# Transport plumbing params that carry no user-facing meaning on SDK pages.
# They stay in `params` (the skeleton mirrors the source), flagged so the page
# renderer can fold them.
PLUMBING_PARAMS = frozenset(
    {
        "extra_query",
        "extra_body",
        "extra_headers",
        "return_raw",
        "timeout",
        "max_pages",
        "stream",
        "poll_interval",
        "poll_timeout",
    }
)


def fail(message: str) -> None:
    print(f"CLOUD_SDK_EXTRACTOR: {message}", file=sys.stderr)
    raise SystemExit(2)


def resolve_plane(cls: type, method_planes: set[str]) -> str:
    """Plane of a service class, decided in priority order:

    1. data modules are data;
    2. a generated global/region base in the MRO decides (handwritten wrappers
       subclassing a generated client);
    3. otherwise (standalone handwritten wrapper calling `self._call` directly,
       e.g. notebooks / pipelines) the planes of its own extracted methods
       decide;
    4. last resort: name hint, then global.
    """
    if getattr(cls, "__module__", "").startswith("zilliz_sdk.data"):
        return "data"
    for base in cls.__mro__:
        name = getattr(base, "__module__", "")
        if "_generated.global_plane" in name:
            return "global"
        if "_generated.region_plane" in name:
            return "region"
    planes = method_planes or set()
    if planes and planes <= {"region"}:
        return "region"
    if planes & {"global"}:
        return "global"
    return "region" if "region" in cls.__name__.lower() else "global"


def format_annotation(raw: Any) -> Any:
    """Normalize one annotation to a JSON-friendly string, or None."""
    if raw is inspect.Parameter.empty or raw is inspect.Signature.empty or raw is None:
        return None
    text = raw if isinstance(raw, str) else str(raw)
    text = re.sub(r"\s+", " ", text).strip()
    return text or None


def format_default(raw: Any) -> Any:
    if raw is inspect.Parameter.empty:
        return None
    if raw is None:
        return {"literal": None}
    if isinstance(raw, bool) or isinstance(raw, int) or isinstance(raw, float):
        return {"literal": raw}
    if isinstance(raw, str):
        return {"literal": raw}
    if isinstance(raw, tuple):
        return {"literal": [format_default(item) for item in raw]}
    return {"repr": re.sub(r"\s+", " ", repr(raw))}


def signature_of(fn: Any) -> inspect.Signature | None:
    try:
        return inspect.signature(fn, eval_str=False)
    except (TypeError, ValueError):
        return None


def extract_params(fn: Any) -> list[dict[str, Any]]:
    params: list[dict[str, Any]] = []
    signature = signature_of(fn)
    if signature is None:
        return params
    for name, param in signature.parameters.items():
        if name == "self" or param.kind is inspect.Parameter.VAR_POSITIONAL:
            continue
        if param.kind is inspect.Parameter.VAR_KEYWORD:
            params.append({"name": name, "variadic": True, "annotation": None, "default": None, "plumbing": False})
            continue
        params.append(
            {
                "name": name,
                "variadic": False,
                "annotation": format_annotation(param.annotation),
                "default": format_default(param.default),
                "required": param.default is inspect.Parameter.empty,
                "plumbing": name in PLUMBING_PARAMS or name.startswith("extra_"),
            }
        )
    return params


def pagination_of(fn: Any) -> dict[str, Any] | None:
    spec = getattr(fn, "_pagination", None)
    if spec is None:
        return None
    fields = {}
    for field in ("mode", "page_param", "size_param", "items_field", "next_cursor_field", "count_field"):
        value = getattr(spec, field, None)
        if value is not None:
            fields[field] = value
    return fields


def _is_within(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def _sdk_src_root(module_file: Path) -> Path | None:
    for parent in (module_file.parent, *module_file.parents):
        if parent.name == "zilliz_sdk":
            return parent.parent
    return None


def _module_file_for(src_root: Path, dotted: str) -> Path | None:
    candidate = src_root.joinpath(*dotted.split("."))
    module_py = candidate.with_suffix(".py")
    init_py = candidate / "__init__.py"
    if module_py.is_file() and _is_within(module_py, src_root):
        return module_py
    if init_py.is_file() and _is_within(init_py, src_root):
        return init_py
    return None


class _StringConstantResolver:
    """Resolve plane/method/path arguments that are literals or imported constants."""

    def __init__(self, module_file: Path, tree: ast.AST):
        self.module_file = module_file
        self.tree = tree
        self.src_root = _sdk_src_root(module_file)
        self._trees: dict[Path, ast.AST] = {module_file.resolve(): tree}

    def parse(self, module_file: Path) -> ast.AST:
        key = module_file.resolve()
        cached = self._trees.get(key)
        if cached is not None:
            return cached
        tree = ast.parse(module_file.read_text(encoding="utf-8"), filename=str(module_file))
        self._trees[key] = tree
        return tree

    def resolve_arg(self, arg: ast.AST) -> str | None:
        if isinstance(arg, ast.Constant) and isinstance(arg.value, str):
            return arg.value
        if isinstance(arg, ast.Name):
            return self.resolve_name(self.module_file, self.tree, arg.id, seen=set())
        if (
            isinstance(arg, ast.Attribute)
            and isinstance(arg.value, ast.Name)
            and isinstance(arg.attr, str)
        ):
            imported = self.imported_module_file(self.module_file, self.tree, arg.value.id)
            if imported is None:
                return None
            return self.resolve_name(imported, self.parse(imported), arg.attr, seen=set())
        return None

    def resolve_name(
        self,
        module_file: Path,
        tree: ast.AST,
        name: str,
        *,
        seen: set[tuple[str, str]],
    ) -> str | None:
        key = (str(module_file.resolve()), name)
        if key in seen:
            return None
        seen.add(key)
        assigned = self.module_assignment(tree, name)
        if assigned is not None:
            if isinstance(assigned, ast.Constant) and isinstance(assigned.value, str):
                return assigned.value
            if isinstance(assigned, ast.Name):
                return self.resolve_name(module_file, tree, assigned.id, seen=seen)
            return None
        imported = self.imported_name(module_file, tree, name)
        if imported is None:
            return None
        target_file, original = imported
        return self.resolve_name(target_file, self.parse(target_file), original, seen=seen)

    def module_assignment(self, tree: ast.AST, name: str) -> ast.AST | None:
        found: ast.AST | None = None
        for node in tree.body:
            value: ast.AST | None = None
            targets: list[ast.AST] = []
            if isinstance(node, ast.Assign):
                targets = list(node.targets)
                value = node.value
            elif isinstance(node, ast.AnnAssign) and node.value is not None:
                targets = [node.target]
                value = node.value
            if value is None:
                continue
            for target in targets:
                if isinstance(target, ast.Name) and target.id == name:
                    found = value
        return found

    def imported_name(self, module_file: Path, tree: ast.AST, local_name: str) -> tuple[Path, str] | None:
        for node in tree.body:
            if not isinstance(node, ast.ImportFrom):
                continue
            for alias in node.names:
                bound = alias.asname or alias.name
                if bound != local_name or alias.name == "*":
                    continue
                target = self.import_from_file(module_file, node)
                if target is None:
                    return None
                return target, alias.name
        return None

    def imported_module_file(self, module_file: Path, tree: ast.AST, local_name: str) -> Path | None:
        for node in tree.body:
            if isinstance(node, ast.Import):
                for alias in node.names:
                    bound = alias.asname or alias.name.split(".", 1)[0]
                    if bound == local_name and self.src_root is not None:
                        return _module_file_for(self.src_root, alias.name)
            if isinstance(node, ast.ImportFrom):
                for alias in node.names:
                    bound = alias.asname or alias.name
                    if bound != local_name:
                        continue
                    parent = self.import_from_file(module_file, node)
                    if parent is None or parent.name != "__init__.py":
                        return None
                    package_dir = parent.parent
                    nested_py = package_dir / f"{alias.name}.py"
                    nested_init = package_dir / alias.name / "__init__.py"
                    if nested_py.is_file():
                        return nested_py
                    if nested_init.is_file():
                        return nested_init
        return None

    def import_from_file(self, module_file: Path, node: ast.ImportFrom) -> Path | None:
        if node.level:
            package_dir = module_file.parent
            for _ in range(node.level - 1):
                package_dir = package_dir.parent
            if node.module:
                candidate = package_dir.joinpath(*node.module.split("."))
            else:
                candidate = package_dir
            module_py = candidate.with_suffix(".py")
            init_py = candidate / "__init__.py"
            if module_py.is_file():
                return module_py
            if init_py.is_file():
                return init_py
            return None
        if not node.module or self.src_root is None:
            return None
        return _module_file_for(self.src_root, node.module)


def http_endpoints_of(module_file: Path | None, class_name: str) -> dict[str, dict[str, str]]:
    """AST pass: `_call(plane, METHOD, PATH, ...)` and `_call_region_raw(METHOD, PATH, ...)`."""
    if module_file is None or not module_file.is_file():
        return {}
    tree = ast.parse(module_file.read_text(encoding="utf-8"), filename=str(module_file))
    resolver = _StringConstantResolver(module_file, tree)
    endpoints: dict[str, dict[str, str]] = {}
    for node in tree.body:
        if not (isinstance(node, ast.ClassDef) and node.name == class_name):
            continue
        for item in node.body:
            if not isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            found: set[tuple[str, str, str]] = set()
            for sub in ast.walk(item):
                if not (isinstance(sub, ast.Call) and isinstance(sub.func, ast.Attribute)):
                    continue
                if sub.func.attr == "_call":
                    arity, region_raw = 3, False
                elif sub.func.attr == "_call_region_raw":
                    arity, region_raw = 2, True
                else:
                    continue
                constants = sub.args[:arity]
                # Fail closed: a call whose plane/method/path cannot be resolved
                # to a string constant cannot be read statically, and silently
                # skipping it would drop the operation's HTTP triple.
                values = [resolver.resolve_arg(arg) for arg in constants]
                if len(constants) < arity or any(value is None for value in values):
                    fail(
                        f"{class_name}.{item.name} calls {sub.func.attr}(...) with non-constant "
                        "plane/method/path arguments; the upstream call convention changed — "
                        "fix the extractor before producing a skeleton"
                    )
                found.add(("region", values[0], values[1]) if region_raw else (values[0], values[1], values[2]))
            if len(found) > 1:
                # ast.walk is breadth-first, so "first match wins" would be an
                # arbitrary pick between genuinely different operations.
                fail(
                    f"{class_name}.{item.name} issues {len(found)} different HTTP calls; "
                    "one method must map to one operation — fix the extractor before producing a skeleton"
                )
            if found:
                plane, method, path = next(iter(found))
                endpoints[item.name] = {"plane": plane, "method": method, "path": path}
    return endpoints


def iter_candidates(name: str) -> list[str]:
    if name.startswith("list_"):
        candidates = [f"iter_{name[5:]}"]
    elif name.startswith("get_"):
        candidates = [f"iter_{name[4:]}"]
    else:
        candidates = []
    candidates.append(f"iter_{name}")
    return candidates


def clean_doc(fn: Any) -> str | None:
    doc = inspect.getdoc(fn)
    if not doc:
        return None
    return doc.strip() or None


def cached_properties(cls: type) -> dict[str, Any]:
    """Ordered {key: resolver function} of cached_property attributes on one class."""
    found: dict[str, Any] = {}
    for key, value in vars(cls).items():
        if isinstance(value, functools.cached_property):
            found[key] = value.func
    return found


def return_class_of(resolver: Any) -> type | None:
    try:
        hints = typing_hints(resolver)
    except Exception:
        return None
    hint = hints.get("return")
    return hint if isinstance(hint, type) else None


def typing_hints(fn: Any) -> dict[str, Any]:
    import typing

    return typing.get_type_hints(fn)


def class_methods(cls: type) -> list[tuple[str, Any]]:
    """Public own methods of one class, in source definition order."""
    methods = []
    for name, value in vars(cls).items():
        if name.startswith("_"):
            continue
        if isinstance(value, (staticmethod, classmethod, property)):
            continue
        if isinstance(value, functools.cached_property):
            continue
        if callable(value):
            methods.append((name, value))
    return methods


def service_methods(cls: type, http_map: dict[str, dict[str, dict[str, str]]]) -> list[dict[str, Any]]:
    """Walk the zilliz_sdk part of the MRO base-most first; derived overrides win."""
    chain = [base for base in reversed(cls.__mro__) if getattr(base, "__module__", "").startswith("zilliz_sdk")]
    collected: dict[str, dict[str, Any]] = {}
    order: list[str] = []
    seen: set[str] = set()
    for base in chain:
        module = sys.modules.get(base.__module__)
        module_file = Path(module.__file__) if module and module.__file__ else None
        class_http = http_endpoints_of(module_file, base.__name__)
        http_map.update(class_http)
        generated_module = "_generated" in (base.__module__ or "")
        for name, fn in class_methods(base):
            if name in seen:
                continue
            seen.add(name)
            order.append(name)
            signature = signature_of(fn)
            collected[name] = {
                "name": name,
                "signature_class": base.__name__,
                "module": base.__module__,
                "generated": generated_module,
                "params": extract_params(fn),
                "pagination": pagination_of(fn),
                "docstring": clean_doc(fn),
                "returns": format_annotation(signature.return_annotation) if signature else None,
                "http": class_http.get(name),
            }
    methods = [collected[name] for name in order]
    iter_names = {method["name"] for method in methods if method["name"].startswith("iter_")}
    consumed: set[str] = set()
    for method in methods:
        if method["name"].startswith("iter_"):
            continue
        for candidate in iter_candidates(method["name"]):
            if candidate in iter_names:
                method["iter_variant"] = candidate
                consumed.add(candidate)
                break
    for method in methods:
        method.setdefault("iter_variant", None)
        if method["generated"] and not method["name"].startswith("iter_") and method["http"] is None:
            fail(
                f"generated method {method['signature_class']}.{method['name']} has no _call HTTP triple; "
                "the upstream call convention changed — fix the extractor before producing a skeleton"
            )
    return methods


def _hints_safe(fn: Any) -> bool:
    try:
        typing_hints(fn)
        return True
    except Exception:
        return False


def collect_service(key: str, mount: str, cls: type, root: bool) -> dict[str, Any]:
    http_map: dict[str, dict[str, dict[str, str]]] = {}
    methods = service_methods(cls, http_map)
    method_planes = {method["http"]["plane"] for method in methods if method["http"]}
    nested = []
    for child_key, resolver in cached_properties(cls).items():
        child_cls = return_class_of(resolver)
        if child_cls is None:
            fail(f"cannot resolve return class of {cls.__name__}.{child_key}")
        nested.append(
            collect_service(
                child_key,
                f"{mount}.{child_key}",
                child_cls,
                root=False,
            )
        )
    return {
        "key": key,
        "mount": mount,
        "root": root,
        "plane": resolve_plane(cls, method_planes),
        "client_class": cls.__name__,
        "module": cls.__module__,
        "generated": "_generated" in (cls.__module__ or ""),
        "docstring": clean_doc(cls),
        "methods": methods,
        "nested": nested,
    }


def flatten(services: list[dict[str, Any]]) -> list[dict[str, Any]]:
    flat: list[dict[str, Any]] = []
    stack = list(services)
    while stack:
        service = stack.pop(0)
        children = service["nested"]
        flat.append({**service, "nested": [child["mount"] for child in children]})
        stack = list(children) + stack
    flat.sort(key=lambda service: (PLANE_ORDER[service["plane"]], service["mount"]))
    return flat


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, help="path to vdc/zilliz-cloud-sdk at the pinned tag")
    parser.add_argument("--tag", required=True, help="pinned release tag, e.g. zilliz-sdk-v0.1.2")
    parser.add_argument("--commit", required=True, help="peeled commit of the pinned tag")
    parser.add_argument("--out", required=True, help="skeleton JSON output path")
    parser.add_argument("--expect-mounts", default="", help="comma-separated mounts that must resolve (fail-closed)")
    args = parser.parse_args()

    source = Path(args.source).resolve()
    src = source / "src"
    if not (src / "zilliz_sdk").is_dir():
        fail(f"{src} does not contain the zilliz_sdk package")
    sys.path.insert(0, str(src))

    import zilliz_sdk  # noqa: PLC0415  (path bootstrapped above)
    from zilliz_sdk.client import ZillizCloudClient

    pyproject = tomllib.loads((source / "pyproject.toml").read_text(encoding="utf-8"))
    version = pyproject["project"]["version"]
    pinned_tag = args.tag.removeprefix("zilliz-sdk-v")
    if version != pinned_tag:
        fail(f"source pyproject version {version} does not match pin {pinned_tag}")

    roots = []
    for key, resolver in cached_properties(ZillizCloudClient).items():
        cls = return_class_of(resolver)
        if cls is None:
            fail(f"cannot resolve return class of ZillizCloudClient.{key}")
        roots.append((key, cls))
    roots.sort(key=lambda item: item[0])

    services = [collect_service(key, key, cls, root=True) for key, cls in roots]
    mounts = [service["mount"] for service in flatten(services)]
    if args.expect_mounts:
        expected = {item.strip() for item in args.expect_mounts.split(",") if item.strip()}
        missing = sorted(expected - set(mounts))
        if missing:
            fail(f"expected mounts missing from the pinned client: {', '.join(missing)}")
        extra = sorted(set(mounts) - expected)
        if extra:
            fail(f"unexpected mounts resolved from the pinned client: {', '.join(extra)}")

    skeleton = {
        "source": {
            "repo": "zilliztech/zilliz-cloud",
            "path": "vdc/zilliz-cloud-sdk",
            "tag": args.tag,
            "commit": args.commit,
            "package": "zilliz-sdk",
            "version": version,
        },
        "client": {"class": ZillizCloudClient.__name__, "module": ZillizCloudClient.__module__},
        "services": flatten(services),
    }

    counts: dict[str, int] = {}
    for service in skeleton["services"]:
        plane = service["plane"]
        counts[plane] = counts.get(plane, 0) + len(service["methods"])
    counts["services"] = len(skeleton["services"])
    counts["pages"] = len({service["mount"].split(".")[0] for service in skeleton["services"]})

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(skeleton, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(counts, sort_keys=True))
    print(f"skeleton written: {out}")


if __name__ == "__main__":
    main()
