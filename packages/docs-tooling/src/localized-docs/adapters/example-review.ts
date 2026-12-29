import { spawnSync } from 'node:child_process'
import type { InspectExamples } from '../core/example-review.ts'

// Never execute an example. Return only SDK identifiers, equivalence flags
// and allowlisted non-sensitive settings. In particular, exclude endpoints,
// variables, comments, credentials, filters and the raw source.
const parser = `
import ast, json, sys, textwrap
from collections import Counter
methods = set("search search_iterator hybrid_search query query_iterator get insert upsert create_collection create_index add_index load_collection add_field MilvusClient".split())
options = set("search_params param params index_params metric_type limit offset batch_size timeout output_fields filter consistency_level partition_names anns_field round_decimal radius range_filter top_k dim dimension auto_id enable_dynamic_field enable_analyzer enable_match nullable region uri host".split())
clients = {"MilvusClient", "Collection"}

def calls(text):
    tree = ast.parse(textwrap.dedent(text))
    imported = {entry.name for node in tree.body if isinstance(node, ast.ImportFrom) and node.module == "pymilvus"
                for entry in node.names if not entry.asname and entry.name in clients}
    # Only attribute a call to PyMilvus when a single, earlier module-level
    # assignment binds its receiver. Never guess from the variable's spelling.
    writes = Counter(n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)))
    top_level = {n.value for n in tree.body if isinstance(n, (ast.Assign, ast.Expr))}
    bindings = {}
    for node in tree.body:
        if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
            value = node.value
            target = node.targets[0].id
            if (isinstance(value, ast.Call) and isinstance(value.func, ast.Name) and
                    value.func.id in imported and value.func.id not in writes and writes[target] == 1):
                bindings[target] = (value.func.id, node.lineno)
    result = {}
    for call in ast.walk(tree):
        if not isinstance(call, ast.Call): continue
        name = getattr(call.func, 'attr', None) or getattr(call.func, 'id', None)
        if name not in methods: continue
        args = {kw.arg: kw.value for kw in call.keywords}
        owner = getattr(getattr(call.func, 'value', None), 'id', None)
        sdk, line = bindings.get(owner, ("unknown", 0))
        if call not in top_level or line >= call.lineno or call.args:
            sdk = "unknown"
        if name in result or None in args or len(args) != len(call.keywords):
            result[name] = None
        else:
            result[name] = (args, sdk, call)
    return result

def safe_value(key, value):
    if value is None: return None
    if key in {"batch_size", "limit", "nprobe", "level"} and isinstance(value, ast.Constant):
        if type(value.value) is int and 0 < value.value <= 1000000: return value.value
    if key == "metric_type" and isinstance(value, ast.Constant) and value.value in ("L2", "COSINE", "IP"):
        return value.value
    if key in {"param", "search_params", "params"} and isinstance(value, ast.Dict):
        fields = {"nprobe", "level"} if key == "params" else {"metric_type", "params"}
        clean = {}
        for k, v in zip(value.keys, value.values):
            if not isinstance(k, ast.Constant) or k.value not in fields or k.value in clean: return "other"
            clean[k.value] = safe_value(k.value, v)
            if clean[k.value] == "other": return "other"
        return clean
    return "other"

def expr(value):
    return ast.dump(value) if value is not None else None

def compare(triple):
    before, after, local = map(calls, triple)
    changes = []
    for method, current in after.items():
        if not current or not before.get(method) or not local.get(method): continue
        old, old_sdk, _ = before[method]
        new, new_sdk, call = current
        zh, zh_sdk, local_call = local[method]
        for key in options.intersection(new):
            if expr(old.get(key)) == expr(new[key]) or expr(zh.get(key)) == expr(new[key]): continue
            change = "changed" if key in old else "added"
            prior = old.get(key)
            if key == "search_params" and key not in old and "param" not in new and expr(old.get("param")) == expr(new[key]):
                if "param" in zh: return None
                change, prior = "renamed", old["param"]
            state = "absent" if key not in zh else "previous" if expr(zh[key]) == expr(prior) else "different"
            def rest(node):
                return (expr(node.func), list(map(expr, node.args)), [expr(k) for k in node.keywords if k.arg != key])
            changes.append(dict(method=method, parameter=key, change=change, chinese=state,
                sdk=[old_sdk, new_sdk, zh_sdk], values=[safe_value(key,v) for v in (prior,new[key],zh.get(key))],
                sameCall=rest(call)==rest(local_call)))
    return changes[0] if len(changes) == 1 else None

results = []
for triple in json.load(sys.stdin):
    try:
        results.append(compare(triple))
    except (SyntaxError, ValueError, TypeError, RecursionError):
        results.append(None)
print(json.dumps(results))
`

export const inspectExamples: InspectExamples = examples => {
  const input = JSON.stringify(examples)
  if (!examples.length || examples.length > 24 || Buffer.byteLength(input) > 512 * 1024) return
  const result = spawnSync('python3', ['-I', '-S', '-B', '-X', 'utf8', '-c', parser], {
    input, encoding: 'utf8', timeout: 3000, maxBuffer: 64 * 1024, env: { PATH: process.env.PATH },
  })
  if (result.status === 0) return JSON.parse(result.stdout)
}
