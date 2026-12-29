import { spawnSync } from 'node:child_process'
import type { InspectExamples } from '../core/example-review.ts'

// Parse all three versions locally. Only allowlisted public SDK names and
// relationships between arguments leave this process. Never execute examples.
const parser = `
import ast, json, sys, textwrap
methods = set("search search_iterator hybrid_search query query_iterator get insert upsert create_collection create_index add_index load_collection add_field MilvusClient".split())
options = set("search_params param params index_params metric_type limit offset batch_size timeout output_fields filter consistency_level partition_names anns_field round_decimal radius range_filter top_k dim dimension auto_id enable_dynamic_field enable_analyzer enable_match nullable region uri host".split())

def calls(text):
    tree = ast.parse(textwrap.dedent(text))
    result = {}
    for call in ast.walk(tree):
        if not isinstance(call, ast.Call): continue
        name = getattr(call.func, 'attr', None) or getattr(call.func, 'id', None)
        if name not in methods: continue
        args = {kw.arg: ast.dump(kw.value) for kw in call.keywords}
        if name in result or None in args or len(args) != len(call.keywords):
            result[name] = None
        else:
            result[name] = args
    return result

def compare(triple):
    before, after, local = map(calls, triple)
    changes = []
    for method, new in after.items():
        old, zh = before.get(method), local.get(method)
        if old is None or new is None or zh is None: continue
        for key in options.intersection(new):
            if old.get(key) == new[key] or zh.get(key) == new[key]: continue
            change = "changed" if key in old else "added"
            if key == "search_params" and key not in old and "param" not in new and old.get("param") == new[key]:
                # Avoid claiming a missing setting if Chinese still uses the old interface.
                if "param" in zh: return None
                change = "renamed"
            state = "absent" if key not in zh else "previous" if zh[key] == old.get(key) else "different"
            changes.append(dict(method=method, parameter=key, change=change, chinese=state))
    return changes[0] if len(changes) == 1 else None

results = []
for triple in json.load(sys.stdin):
    try:
        results.append(compare(triple))
    except (SyntaxError, ValueError, RecursionError):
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
