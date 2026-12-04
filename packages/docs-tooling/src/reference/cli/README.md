# CLI reference pipeline

Agent-produced reference for **zilliz-cli** only. The full rationale lives in
the team design repo (`milvus-zilliz-docs-design`, design/13: CLI、Terraform 与
cloud-sdk 参考文档的 Agent 生产).

## Product boundary

This directory serves the **Zilliz CLI** product: its fragments describe Click
commands, and its lock pins the CLI release source commit
(`zilliztech/zilliz-cloud` → `vdc/zilliz-cli`).

It does **not** cover **zilliz-sdk** (the Python control-plane SDK). That is a
separate cloud-side instance with its own directory
(`packages/docs-tooling/src/reference/cloud-sdk/`), its own lock
(`cloud-sdk-upstream-lock.json`, anchored at `zilliz-sdk-v<version>` tags), and
its own page set. The two never share fragments, locks, pages, or workflows.

One narrow intersection is an extractor-harness detail: releases of the CLI
published after the 2026-11-30 transport convergence import the SDK
(`zilliz-sdk>=0.1.0`) at startup. If a future pin moves to such a release, the
P1 extractor must also check out `vdc/zilliz-cloud-sdk` at the same commit so
the Click tree can be imported. That is a runtime dependency of the documented
CLI, not a merge of the two documentation products.

## Landing page ownership

`Overview.md` (slug `/cli/cli/overview`) is **hand-authored and master-owned**:
it stays in `masterAuthoritativePaths` and is not part of the generated page
set. `categories.json` declares it as the sidebar landing item
(`cli/cli/Overview`) and the generator reproduces that navigation entry, but
`generateReference` never writes the page. The shadow audit asserts that
`Overview.md` exists in the target tree for every locale, so a cutover that
drops it fails before publication.

## Layout

```
contracts/   six JSON Schemas: command fragment, fragment inventory, sidebar
             categories, upstream lock, upstream skeleton, upstream ledger
meta/commands/   one fragment file per command group (inline x-i18n)
meta/categories.json        sidebar order (three top categories today)
meta/fragment-inventory.json  generated page contract, regenerated from fragments
meta/upstream/cli-upstream-lock.json  release → source commit pin
meta/upstream/ledger.json   hidden/new command inclusion decisions (D3)
templates/page.md           page shell (frontmatter + preamble)
cliFragments.js             load + validate fragments and inventory
cliGen.js                   deterministic generator (pages + sidebars)
cliDerivationManifest.js    fragment-hash manifest (cli-derivation.json)
scripts/bootstrap-from-dev.js  one-off: dev trilingual pages → fragments
scripts/shadow-audit.js     shadow generation vs origin/dev comparison
```

## Commands

```bash
# Contract gate (fragments, inventory, schemas, generator, manifest)
pnpm test:cli-publication-contract

# One-off bootstrap from an origin/dev export (never runs in CI)
node packages/docs-tooling/src/reference/cli/scripts/bootstrap-from-dev.js \
  --tree /tmp/cli-dev-tree \
  --out packages/docs-tooling/src/reference/cli/meta \
  --report /tmp/cli-bootstrap-report.json

# Shadow audit: generate into a temp root and compare with the dev export
node packages/docs-tooling/src/reference/cli/scripts/shadow-audit.js \
  --tree /tmp/cli-dev-tree \
  --out /tmp/cli-shadow \
  --report /tmp/cli-shadow/audit.json
```

The dev export contains `content/en/reference/cli/cli`,
`content/zh-CN/reference/cli/cli`,
`i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli`, and
`generated/en/sidebars/cli.sidebar.js` and
`generated/zh-CN/sidebars/cli.sidebar.js`.

## Expected normalizations (shadow audit classifies these)

The lark-lane pages drifted in presentation, not in content. The generator
normalizes the following; the audit reports them as expected diffs:

- section heading labels and anchors (`Usage`, `Synposis`, `概要/语法/概述/…`)
  collapse onto one per-locale dictionary with stable anchors;
- `**[REQUIRED]**` / `**[必需]**` / `**[必須]**` markers are re-rendered from
  the structural `required` flag, so zh/ja pages gain markers the translation
  had dropped;
- pages that fold the options list into a `Usage` section are re-emitted as a
  normal `Synopsis` + `Options` pair;
- Feishu frontmatter (`type`, `token`, `keywords`, `notebook`) is dropped
  (the audit counts the affected pages);
- required `**[REQUIRED]**` markers dropped by the zh/ja translations are
  restored from the structural `required` flag (the audit compares
  required-ness as data, so a flipped fragment flag fails even though the
  text comparison strips marker lines);
- the meta description is derived from the summary's first paragraph (dev
  kept a stale frontmatter description on some pages; the audit reports that
  drift separately);
- the dead empty `Completion` navigation node (en only) is not carried into
  the generated sidebar. The audit only normalizes the dev side, so a
  generated group that mistakenly renders empty still fails the comparison.

Slugs, file paths, page bodies (after those normalizations), internal links,
and the sidebar tree are required to match the dev tree exactly.