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
meta/upstream/cli-upstream-skeleton.json  machine-reflected Click tree at the pin
meta/upstream/ledger.json   hidden/new command inclusion decisions (D3)
templates/page.md           page shell (frontmatter + preamble)
cliFragments.js             load + validate fragments and inventory
cliGen.js                   deterministic generator (pages + sidebars)
cliDerivationManifest.js    fragment-hash manifest (cli-derivation.json)
upstream/                   pin → sparse checkout → Click reflection → skeleton,
                            plus the deterministic skeleton-vs-fragments gap list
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

## Upstream skeleton and gap list

The fragments describe the CLI; the skeleton is what the pinned release actually
reflects to. The lane is read-only: it never writes the lock, and a pin moves
only through a reviewed refresh PR.

```bash
# Contract gate for the extractor, diff, and watchdog
pnpm test:cli-upstream

# Diff the committed skeleton against the fragments (no Python, no network)
node packages/docs-tooling/src/reference/cli/upstream/cliUpstreamGap.js \
  --out tmp/cli-upstream-gap

# Re-extract the pinned commit first (python3 + upstream/python/requirements.txt),
# and require the committed skeleton to be exactly reproducible
node packages/docs-tooling/src/reference/cli/upstream/cliUpstreamGap.js \
  --verify-skeleton --out tmp/cli-upstream-gap

# After a reviewed pin bump: rewrite the skeleton baseline from the new pin
node packages/docs-tooling/src/reference/cli/upstream/cliUpstreamGap.js \
  --refresh-skeleton --write-skeleton

# Release watchdog (read-only; runs daily in CI)
node scripts/cli-upstream/drift-watchdog.js --out tmp/cli-upstream-watchdog
```

The extractor imports `zilliz_cli.cli` from a sparse checkout of the pinned
commit and walks the whole Click tree, including groups that only exist after
the model registry loads. It writes `cli-upstream-skeleton.json` atomically and
fails closed: no partial file, no guessed types, no silently skipped
subcommands. `CLI_UPSTREAM_PYTHON` selects the interpreter (default `python3`);
the watchdog workflow installs `upstream/python/requirements.txt` and therefore
runs the reflection tests that the plain Node job reports as skips.

The gap report answers three questions:

- **new upstream commands** — leaves with no page, split visible vs hidden
  (hidden commands need a `ledger.json` decision; the default is not to
  document them);
- **removed / reshaped commands** — documented commands that disappeared or
  became a group;
- **parameter drift** — command-specific options and arguments that exist on one
  side only, plus required flips and `requiredUnless` flips (a
  required↔conditionally-required change is invisible to a plain required
  comparison).

Noise policy: the root command's inherited options (`--output`, `--no-header`,
`--query`, `--api-key`) and the options the model command factory synthesizes on
every applicable command (`--wait`, `--all`, `--body`, `--yes`) are excluded from
per-command findings and counted once in the `systematic` table. Upstream
parameters marked `hidden` are excluded too — hidden surface is a ledger
decision (D3), not drift; a *documented* option that upstream hides still shows
up as doc-only. Two parameters that collapse onto one canonical flag fail the
report instead of letting the last one win. Type
differences are informational only: Click types JSON-valued flags as `string`
while a fragment records the logical `array`/`object`.

The watchdog compares the newest published `zilliz-v<semver>` tag on the public
mirror with the pin (a new release is drift) and reports commits past the pin on
`vdc/zilliz-cli` as info, never as documentation drift — unreleased work must not
reach public docs (D2). Since design/14 (D15) it writes the shared report v2
(`lane: "cli"`, ISO `generatedOn`, release facts under `details`) and **exits 0
on both no-drift and drift**; the drift signal is carried by the report, the
dispatch plan, and the Draft refresh PR, not by a red scheduled run. Only a real
scan error exits non-zero. The tag listing follows GitHub's `Link` pagination,
so a release cannot fall off the first page unnoticed.

### Refresh lane

The daily watchdog dispatches `cli-upstream-refresh.yml` when a newer release
appears; a manual dispatch is the fallback (design/14 §3.4). The refresh lane
turns the signal into one reviewed draft PR:

```bash
# report whether a newer release needs a bump (read-only; exit 1 if so)
node scripts/cli-upstream/refresh.js --out tmp/cli-upstream-refresh

# reconcile fragments and write inventory + skeleton, lock last (what CI runs)
node scripts/cli-upstream/refresh.js --apply --out tmp/cli-upstream-refresh

# pin one exact published release instead of the newest
node scripts/cli-upstream/refresh.js --release 2.0.5 --apply

# What the watchdog's dispatch step runs (plan only unless --execute):
node scripts/cli-upstream/dispatch-refresh.js \
  --report tmp/cli-upstream-watchdog/watchdog-report.json \
  --lock packages/docs-tooling/src/reference/cli/meta/upstream/cli-upstream-lock.json \
  --out tmp/cli-upstream-watchdog/dispatch-plan.json \
  --repo zilliztech/zdoc --token-env GH_TOKEN
```

The dispatch plan (`dispatch-plan.json` + `.md`, riding the same artifact as the
report) is the evidence of every decision. A source is dispatched only when the
report is drifting, no open `cli-upstream-refresh/<slug>-<7-40 hex>` PR exists,
no refresh run failed in the last 24 hours, and the master lock's
`release.version` is not already the target. Skips carry a closed-vocabulary
reason (`no-drift`, `open-refresh-pr`, `recent-refresh-failure`,
`already-refreshed-at-target`, `unverified-no-token`, `dispatch-failed`). Two
switches stop the automation without editing code: the repository variable
`CLI_UPSTREAM_AUTO_REFRESH_DISABLED` (plan still computed) and a missing
`REST_UPSTREAM_REFRESH_PAT` (the shared PAT; the plan stays `verification:
partial` and nothing is dispatched).

Resolution maps the target tag to the private monorepo commit that **bumps** the
version: the oldest commit after the current pin whose
`vdc/zilliz-cli/pyproject.toml` declares the target version. A later commit that
touches pyproject for packaging reasons carries the same version but is not the
bump, so it is skipped. Provenance comes from the commit's associated PR, with
the squash subject's `(#NNNNN)` as fallback.

`--apply` re-extracts the Click tree at that commit, reconciles fragments in a
staging directory, and installs fragments, inventory, skeleton and lock only
after the staged tree passes the fragment loader and an English generation
smoke gate (lock last), so a failed checkout, reflection, or contract check
leaves the committed tree untouched.
A partial write fails `--verify-skeleton` loudly instead of advertising content
that was never extracted. Exit codes: `0` current or applied, `1` a refresh is
available but was not applied, `2` resolution/extraction failure.

The workflow takes the uniform `source` (must equal the lock's source id) and
`base_ref` (only `master`) inputs plus `release`/`draft_pr`, and opens one draft
PR against `master` whose body is the refresh plan plus the gap report
(single-flight: an open `cli-upstream-refresh/zilliz-cli-*` PR blocks the next
dispatch). The content impact in that body is the input to the next content
batch: new commands and parameter drift are triaged there rather than silently
landing with the pin.

Credentials never ride argv or the remote URL: a token, when needed, is passed
to git as an `http.extraHeader` through the environment (the child also refuses
`GIT_DIR`/`GIT_ASKPASS`/`GIT_SSH_COMMAND`/`GIT_CONFIG_*` inherited from the
caller), and every captured git output is scrubbed before it can reach an error
message or an artifact.

PR delivery (2026-12-14 ruling, matching the REST and Terraform lanes): the
refresh workflow pushes its branch and opens the draft PR with the repo-scoped
`GITHUB_TOKEN`, so the PR author is `github-actions[bot]`. A
GITHUB_TOKEN-created PR never triggers pull_request workflows, so the workflow
dispatches site-validation, shared-docs-validate and localized-docs-validate
explicitly once the PR exists. The shared `REST_UPSTREAM_REFRESH_PAT` is read
only by the watchdog's dispatch step (the watchdog job holds `contents: read`).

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