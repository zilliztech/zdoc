#!/usr/bin/env python3
"""Reflect the pinned zilliz-cli Click tree into cli-upstream-skeleton.json.

Vendored extractor for the zdoc CLI reference pipeline (design/13 §3.1). It
imports the CLI package at the pinned commit and walks the whole Click tree,
including lazily-built model groups, ``click.Argument`` positionals, multi-level
subcommand groups, and hidden nodes. The skeleton is upstream truth for
structure only: it never carries zdoc prose.

The extracted tree is deterministic: subcommands are emitted in sorted order,
parameters keep their Click definition order, and JSON keys keep this file's
insertion order, so re-running against the same commit produces byte-identical
output.

Usage:
    python3 -I extract_cli_skeleton.py \
        --cli-src /path/to/vdc/zilliz-cli/src \
        --release 2.0.5 \
        --repository zilliztech/zilliz-cloud \
        --commit 47bf1fe181930de0a160636dc1c98c63e31e5216 \
        --paths vdc/zilliz-cli \
        --out cli-upstream-skeleton.json

Exit codes: 0 success, 2 extraction failure (no partial file is written).
"""

from __future__ import annotations

import argparse
import importlib
import json
import os
import re
import sys
import tempfile

SCHEMA_VERSION = "1.0"

# ``(unless --body)`` is rendered into the help text by
# ``zilliz_cli.core.command_factory`` for model params carrying
# ``required_unless``; hand-written commands use the same phrasing.
_REQUIRED_UNLESS = re.compile(r"\(unless (--[a-z0-9][a-z0-9-]*)\)")

# Click's built-in type names mapped onto the fragment option vocabulary
# (string / integer / float / boolean / path / array).
_CLICK_TYPE_MAP = {
    "text": "string",
    "string": "string",
    "integer": "integer",
    "int": "integer",
    "float": "float",
    "boolean": "boolean",
    "bool": "boolean",
    "choice": "string",
    "path": "path",
    "file": "path",
    "filename": "path",
    "uuid": "string",
    "datetime": "string",
    "unprocessed": "string",
    "int range": "integer",
    "integer range": "integer",
    "float range": "float",
}


class ExtractionError(RuntimeError):
    """Raised when the upstream tree cannot be reflected reliably."""


def _type_name(param) -> str:
    type_obj = param.type
    if type_obj is None:
        return "string"
    raw = getattr(type_obj, "name", None) or str(type_obj)
    mapped = _CLICK_TYPE_MAP.get(str(raw).strip().lower())
    if mapped:
        return mapped
    raise ExtractionError(
        f"unmapped Click parameter type {raw!r} on parameter {param.name!r}; "
        "extend _CLICK_TYPE_MAP instead of emitting an unknown type"
    )


def _choices(param):
    type_obj = param.type
    choices = getattr(type_obj, "choices", None)
    if not choices:
        return None
    out = []
    for choice in choices:
        if isinstance(choice, (str, int, float)):
            out.append(choice)
        else:
            raise ExtractionError(f"non-scalar Click choice {choice!r} on parameter {param.name!r}")
    return out


def _default(param):
    value = param.default
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    return None


def _envvar(param):
    envvar = getattr(param, "envvar", None)
    if envvar is None:
        return None
    if isinstance(envvar, str):
        return [envvar]
    if isinstance(envvar, (list, tuple)):
        return [str(item) for item in envvar]
    return None


def _required_unless(help_text):
    if not help_text:
        return None
    match = _REQUIRED_UNLESS.search(help_text)
    return match.group(1).lstrip("-") if match else None


def extract_parameter(param, click) -> dict:
    is_argument = isinstance(param, click.Argument)
    help_text = getattr(param, "help", None)

    out = {
        "name": param.name,
        "required": bool(param.required),
        "kind": "argument" if is_argument else "option",
        "type": "array" if (not is_argument and getattr(param, "multiple", False)) else _type_name(param),
    }

    if not is_argument:
        opts = list(param.opts) + list(param.secondary_opts)
        out["opts"] = opts

    envvar = _envvar(param)
    if envvar:
        out["envvar"] = envvar

    choices = _choices(param)
    if choices:
        out["choices"] = choices

    default = _default(param)
    if default is not None:
        out["default"] = default

    if help_text:
        out["help"] = help_text

    required_unless = _required_unless(help_text)
    if required_unless:
        out["requiredUnless"] = required_unless

    # Model-built commands mark requirements on the Click option instead of
    # ``required=True`` (command_factory sets ``_model_required``). A param that
    # is only *conditionally* required (``requiredUnless``) must stay
    # ``required: false``: the schema carries the condition separately, and
    # promoting it would report a plain requirement the CLI does not have.
    if getattr(param, "_model_required", False) and not out["required"] and not required_unless:
        out["required"] = True

    if getattr(param, "hidden", False):
        out["hidden"] = True

    return out


def extract_node(command, path, parent_ctx, click) -> dict:
    name = path[-1]
    ctx = click.Context(command, info_name=name, parent=parent_ctx)
    help_text = command.get_short_help_str() if hasattr(command, "get_short_help_str") else None

    node = {
        "name": name,
        "path": list(path),
        "hidden": bool(getattr(command, "hidden", False)),
        "help": help_text or None,
        "params": [extract_parameter(param, click) for param in command.params],
        "subcommands": [],
    }

    if isinstance(command, click.Group):
        for sub_name in sorted(command.list_commands(ctx)):
            sub_command = command.get_command(ctx, sub_name)
            if sub_command is None:
                raise ExtractionError(f"group {name!r} advertises subcommand {sub_name!r} but returns no command")
            node["subcommands"].append(extract_node(sub_command, path + [sub_name], ctx, click))

    return node


def build_skeleton(command, *, name, entrypoint, release, repository, commit, paths, click) -> dict:
    return {
        "schemaVersion": SCHEMA_VERSION,
        "source": {
            "repository": repository,
            "commit": commit,
            "paths": list(paths),
            "release": release,
        },
        "cli": {
            "name": name,
            "entrypoint": entrypoint,
            "commands": [extract_node(command, [name], None, click)],
        },
    }


def load_root_command(cli_src, module_name, attribute):
    if not os.path.isdir(cli_src):
        raise ExtractionError(f"CLI source directory does not exist: {cli_src}")
    sys.path.insert(0, cli_src)
    try:
        import click  # noqa: F401  (imported here so failures name the missing dependency)
    except ImportError as error:  # pragma: no cover - environment failure
        raise ExtractionError(f"the Click runtime dependency is missing: {error}") from error
    try:
        module = importlib.import_module(module_name)
    except Exception as error:  # noqa: BLE001 - any import-time failure is a failed extraction
        raise ExtractionError(f"cannot import {module_name} from {cli_src}: {error}") from error
    command = getattr(module, attribute, None)
    if command is None:
        raise ExtractionError(f"{module_name}.{attribute} does not exist at the pinned commit")
    return command, sys.modules["click"]


def write_json_atomically(document, out_path):
    directory = os.path.dirname(os.path.abspath(out_path))
    os.makedirs(directory, exist_ok=True)
    payload = json.dumps(document, indent=2, ensure_ascii=False) + "\n"
    handle, tmp_path = tempfile.mkstemp(dir=directory, prefix=".cli-skeleton-", suffix=".json")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as stream:
            stream.write(payload)
        os.replace(tmp_path, out_path)
    except BaseException:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        raise


def parse_args(argv):
    parser = argparse.ArgumentParser(description="Reflect the pinned zilliz-cli Click tree.")
    parser.add_argument("--cli-src", required=True, help="path to <repo>/vdc/zilliz-cli/src")
    parser.add_argument("--module", default="zilliz_cli.cli", help="module that defines the root command")
    parser.add_argument("--attribute", default="main", help="root command attribute on that module")
    parser.add_argument("--name", default="zilliz", help="CLI program name written into the skeleton")
    parser.add_argument("--entrypoint", default="zilliz_cli.cli:entry", help="console entrypoint label")
    parser.add_argument("--release", required=True, help="release version the pin maps to")
    parser.add_argument("--repository", required=True, help="source repository owner/name")
    parser.add_argument("--commit", required=True, help="pinned 40-character commit")
    parser.add_argument("--paths", required=True, nargs="+", help="pinned source-tree paths")
    parser.add_argument("--out", required=True, help="skeleton output path")
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv if argv is not None else sys.argv[1:])
    try:
        command, click = load_root_command(args.cli_src, args.module, args.attribute)
        skeleton = build_skeleton(
            command,
            name=args.name,
            entrypoint=args.entrypoint,
            release=args.release,
            repository=args.repository,
            commit=args.commit,
            paths=args.paths,
            click=click,
        )
        write_json_atomically(skeleton, args.out)
    except ExtractionError as error:
        print(f"EXTRACTION_FAILED: {error}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())