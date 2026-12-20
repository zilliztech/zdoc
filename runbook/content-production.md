# Content production recipes

Task recipes for producing source content. The operator runbook and section index live in [README.md](../README.md).

## Adding a new reference manual

Reference manuals (SDK/API references such as `python`, `java`, `node`, `go`, `cli`, `cpp`, `rust`, and `rest`) are single-sourced from [`packages/docs-tooling/src/manuals/registry.ts`](../packages/docs-tooling/src/manuals/registry.ts). The package-internal ownership map and registration contract live in [`packages/docs-tooling/src/manuals/README.md`](../packages/docs-tooling/src/manuals/README.md).

This runbook covers the complete end-to-end onboarding sequence for both **whole-manual `shared-docs`** groups (the current default for new SDKs, e.g. `node`, `rust`, and the migrated `cpp`/`go`/`java`/`python`) and **Lark Drive** groups (the remaining Lark-sourced manuals are guides-adjacent and on-premise content, not SDK references), distilled from the Rust SDK greenfield rollout (#1515, #1593, #1595, #1599, #1608, #1610) and subsequent consolidation/hardening (#1615–#1650).

> Placeholder convention: `<manual>` is the manual `id` in `registry.ts`; `<sidebar>` is `presentation.sidebar` (usually equal to `<manual>`, such as `rust`, but may differ — for example `rest` uses `restful`).

### Core invariants (read before starting)

1. **Merging the `master` PR does not publish pages to production**: the `master` PR lands tooling wiring, static contracts, and the master-authoritative landing page only. Never commit generated API pages under `content/` (other than declared `preservedFiles` / `preservedPaths` landing pages), anything under `generated/**`, or `sidebar-overrides/en/<sidebar>.json` to `master`. Generated pages land on `dev` through `fetch-docs.yml` after tooling sync.
2. **Standard rollout order is `master PR -> tooling sync to dev -> fetch (publish=false) -> fetch (publish=true)` — no manual `dev` seeding**: unpublished greenfield manuals are tolerated by `sync-master-tooling-to-dev.yml`, `validate-revision-inventory`, full sidebar derivation (#1593), and candidate `write-provenance.mjs` (#1608). Do not hand-seed `content/` or `generated/` on `dev`.
3. **`fetch-docs.yml` never triggers translation**: the retired inline Fetch translation handoff no longer exists; translations run independently through the scheduled `translation-dispatcher` / translation agent pipeline.
4. **Keep the window between `master` merge and first `publish=true` short**: once a new manual lands on `master`, the hourly `translation-dispatcher` (which runs from `master`) fails deterministically until the first `publish=true` Fetch writes the manual's publish commit (`docs(<manual>): publish SDK reference`, or `docs(cli): publish CLI reference` for CLI) and reconciles `dev`. Complete the rollout right after merge rather than leaving the manual unseeded across cycles.
5. **Inspect code and contracts against fresh `origin/master`**: never rely on a stale local feature branch or `dev` generated artifacts when auditing tooling behavior.

---

### Phase 0: Scope adjudication and upstream pre-checks

1. **Choose the source channel**:
   - **Whole-manual `shared-docs` (recommended for new SDKs)**: English source comes from an upstream Git repository (e.g. `milvus-io/web-content`), pinned via `shared-docs/<manual>/lock.yaml` with zero Lark migration debt; Chinese uses local translation (`local('content/zh-CN/reference/api/<manual>/<manual>')`).
   - **Lark Drive**: English source lives in a Feishu Drive folder declared via `remote('drive', root, base, sourceDir, ...)` in `registry.ts`; requires `generate:lark-config` and a `test-matrix.json` `evidence-fetch-publication` entry (see Phase 1.2).
2. **Adjudicate exclusions and dual-channel pages**:
   - Adjudicate contested modules (such as `FileResources`, `Snapshots`, `CDC`, `ResourceGroup`, or internal introspection APIs) against live cloud wire evidence, REST v2 specs, and current `node`/`rust` precedent rather than stale notes.
   - **Dual-channel publishing works out of the box (#1635)**: when `lock.yaml` pins distinct `current` and `next` upstream SHAs and a page exists only in `next`, keeping it out of `manual.yaml`'s `exclude` list publishes it automatically as a whole-page `channel: next` document (carrying `sidebar_custom_props` / `customProps.channel: "next"`). Do not author block-level `<NextChannel>` inside a whole-page `next` document (`MERGE_NESTED_CHANNEL`); cross-page links from two-version merged pages are automatically gated by `<NextChannel>`.
   - Record an exact page count ledger: `total upstream pages - excluded pages = expected published pages`. Use this count as a hard acceptance gate in sandbox and `dev` verification.
3. **Pre-check upstream syntax and layout (`shared-docs` only)**:
   - **Identifiers and nested directories**: the engine supports `snake_case` page IDs (#1515) and preserves full upstream nested directory hierarchies with recursive sidebar categories (#1615 — e.g. `Collections/Function/BoostRerank.md` publishes to `Collections/Function/Function-BoostRerank`, and `manual.yaml` `metadata` accepts nested prefixes like `Collections/Function/`).
   - **Links and connection values**: check for language-specific autolinks (such as Rust `::` paths handled via `LINK_INTRA_DOC`) and sample connection strings (for example, narrow `product-names.yaml` from bare `localhost` to `localhost:19530` if reranker examples legitimately call a local server on another port).
4. **Separate repository-owned vs. Feishu-owned entry links**:
   - **In the `master` PR**: auto-derived navbar dropdown entry plus the master-authoritative English Guides home (`content/en/guides/tutorials/home.md`) if applicable.
   - **In a separate Feishu follow-up (never on `master`)**: Chinese Guides home, en/zh `install-sdks`, en/zh `agents-and-prompts`, and Guides Base client-reference link rows — those pages are Fetch outputs and cannot be edited on `master`.

---

### Phase 1: `master` wiring checklist

Create an isolated worktree under `.claude/worktrees/<task>` from fresh `origin/master` and run `pnpm install --frozen-lockfile`.

#### 1.1 Single source of truth and auto-derived files

1. **Declare the manual in `packages/docs-tooling/src/manuals/registry.ts`**:
   - Add an entry with `id`, `kind: 'reference'`, `sources` (`shared('shared-docs/<manual>')` or `remote('drive', ...)` plus `chineseTranslation: local('content/zh-CN/reference/api/<manual>/<manual>')`), `sourceOrder`, `publications` (including `preservedFiles: ['<manual>.md']` on English), and `presentation` (`referenceKind`, `sidebar`, `sidebarKey`, `label`, `icon`, `href`, `prefix`, `groupOrder`, `navOrder`, `documentIdPrefix`, `landingPage`, etc.).
   - Note that `groupOrder` controls publication ordering while `navOrder` controls navbar ordering; adjust `rest` accordingly if inserting before it.
2. **Create `shared-docs/<manual>/` (`shared-docs` manuals only)** using `shared-docs/rust/` as the template:
   - `source.yaml` — upstream repository, `track`, and `presentation.<manual>` (`title_suffix`, `slug_prefix`, `displayed_sidebar`).
   - `manual.yaml` — `source.dir`, `publish.manual`, `metadata` module/nested-directory ordering, adjudicated `exclude` list, and `milvus_values`.
   - `lock.yaml` — pinned 40-char upstream SHAs for `current` and `next`.
   - `Variables.json` — placeholder substitutions (`endpoint`, `token`, etc.).
   - `product-names.yaml` — disallowed OSS connection defaults under `check` and intentional verbatim prose phrases under `allow`.
3. **Regenerate all master-owned derived artifacts** and commit them to `master`:

   ```bash
   pnpm generate:reference-presentation
   pnpm generate:reconciliation-policy
   pnpm generate:lark-config
   ```

   `generate:reference-presentation` writes five files:
   `config/reference-navigation.json`,
   `packages/site-config/src/sidebars/en/reference.ts`,
   `packages/site-config/src/sidebars/zh-CN/reference.ts`,
   `packages/site-config/src/generated/referencePresentation.ts`, and
   `packages/docs-ui/src/shared/navigation/referenceTargets.generated.ts`.
   Do **not** edit or regenerate `deploy/contracts/localization-inputs.inventory.json` on `master` — it is in `candidateDerivedPaths` (`deploy/contracts/master-tooling-sync.json`) and is regenerated automatically on sync candidates and Fetch reconciliation (run read-only `pnpm check:localization-input-inventory` in Phase 1.4 instead).

   > The following publication and translation runtime consumers now derive automatically from `registry.ts` and require **no hand edits** (#1617, #1637, #1646, #1650):
   > `scripts/validate-generated-sidebars.js`, `scripts/translation/schema.ts` (`ReconciliationGroup` via `RegisteredManualId`), `scripts/translation/selection.js`, `scripts/translation/bootstrap-state.js`, `packages/docs-tooling/src/translation/candidates.ts`, `scripts/translation/fastpath-precheck.js`, `scripts/translation/sdkCliCompletenessReceipt.js`, `scripts/translation/reconciliation-policy.js`, `scripts/translation/migrate-ja-publication-manifest.js`, `scripts/docs-workflow/translation-publication-reconciliation.js`, `scripts/docs-workflow/translation-progress-state.js`, and `scripts/restore-generated-state.test.js`.

#### 1.2 Static contracts and UI touchpoints that still require hand edits

| Category | File(s) | Required edit | Guard / notes |
|---|---|---|---|
| Landing page | `content/en/reference/api/<manual>/<manual>/<manual>.md` | Author the English landing page (modeled on `go.md` / `rust.md`) | `preserved-files-gate` (PR gate) |
| Ownership allowlist | `deploy/contracts/master-tooling-sync.json` | Add the landing page path to `masterAuthoritativePaths` | `ownership-gate` + `preserved-files-gate` |
| Path filters | `deploy/contracts/path-filters.json` | Add `generated/en/sidebars/<sidebar>.sidebar.js` to `canonicalEnglishReference.include` and `siteOwned.en.exclude` | `check:reference-presentation` |
| zh-CN sidebar override | `sidebar-overrides/zh-CN/<sidebar>.json` | Create an empty array seed **`[]`** (**never** commit `sidebar-overrides/en/<sidebar>.json`) | Generated zh-CN `reference.ts` calls `require.resolve` unconditionally |
| UI icon, subnav entry, home link | `packages/docs-ui/src/shared/icons/brands.tsx`<br>`packages/docs-ui/src/en/navigation/navIcons.tsx`<br>`packages/docs-ui/src/shared/theme/DocSidebarItem/Link/index.tsx`<br>`packages/docs-ui/src/shared/theme/CodeBlock/Layout/index.tsx` (optional)<br>`content/en/guides/tutorials/home.md` (optional) | Add brand icon and `kind -> icon` mapping; add `presentation.href` to `SUBNAV_ENTRY_HREFS` in `DocSidebarItem/Link/index.tsx` (note: `href` can differ from `/reference/<manual>`, e.g. `node` uses `/reference/nodejs`; not yet derived from `referenceTargets.generated.ts`); optionally add Guides home link and `packages/docs-ui/src/shared/theme/CodeBlock/Layout/index.tsx` display label | `navIcons.test.tsx` guards `navIcons.tsx` only; audit the other UI files manually |
| Fetch dispatch guard | `.github/workflows/fetch-docs.yml` | Add `<manual>` to the `group` input `Valid groups:` description and the `prepare` job's `case "$SELECTED_GROUP"` allowlist | `scripts/validate-workflow-policy.test.js` (#1625) |
| Restore script list | `scripts/restore-generated-state.sh` | Insert `"generated/en/sidebars/<sidebar>.sidebar.js"` into `paths=(...)` at its exact `groupOrder` position among the `generated/en/sidebars/*` entries (do not append after `restful.sidebar.js` or non-sidebar paths) | `packages/docs-tooling/src/manuals/derive/restoreListParity.test.ts` (#1617, asserts exact order) |
| `shared-docs` group lists (**`shared-docs` only**) | `packages/docs-tooling/src/shared-docs/core/groups.ts`<br>`packages/docs-tooling/src/shared-docs/adapters/detect-groups.cjs`<br>`.github/workflows/shared-docs-lock.yml`<br>`packages/docs-tooling/src/shared-docs/adapters/group-context.ts` | Add `<manual>` to all three `SHARED_DOC_GROUPS` copies and update the supported-groups error text in `group-context.ts` | `testing/workflows.test.ts` + `testing/group-layout.test.ts` |
| Lark evidence matrix (**Lark Drive only**) | `scripts/docs-workflow/test-matrix.json` | Add all three authority paths to `evidence-fetch-publication`: `<outputDir>/**` (matching the manual's publication `outputDir`, e.g. `content/en/reference/api/<manual>/<manual>/**` or versioned `.../v2/**`), `generated/en/sidebars/<sidebar>.sidebar.js`, and `generated/en/manifests/lark-revisions/<manual>.json` (`shared-docs` manuals are exempt because `LARK_SOURCE_TYPES` only covers `wiki`/`drive`/`onePager`) | `scripts/docs-workflow/evidence-groups-contract.test.js` (adding only `<outputDir>/**` passes on `master` only while sidebar/manifest are absent and fails once they land on `dev`) |

#### 1.3 Pinned test fixtures to update in the same PR

Adding a manual changes global group ordering, sidebar sets, and FIFO cardinality. Update and run these pinned suites in the same PR so nothing fails only after merge:

- **Workflow & readiness-gate tests**:
  - `scripts/docs-workflow/content-groups.test.js`
  - `scripts/docs-workflow/group-paths.test.js`
  - `scripts/docs-workflow/fetch-publication-results.test.js`
  - `scripts/docs-workflow/fetch-publication-selection.test.js`
  - `scripts/docs-workflow/replay-fetch-publication-fifo.test.js`
  - `scripts/docs-workflow/evidence-groups-contract.test.js` (Lark Drive manuals)
- **Registry, navigation, sync, and sidebar contracts**:
  - `deploy/contracts/master-tooling-sync-workflow.test.mjs`
  - `packages/docs-tooling/src/manuals/registry.test.ts` — update the `sdkSnapshotGroupIds()` / `snapshotManuals` assertion when onboarding a new Lark Drive reference manual (otherwise Phase 1.4's `pnpm vitest run packages/docs-tooling/src/manuals/` fails)
  - `packages/docs-tooling/src/manuals/derive/referencePresentation.test.ts`
  - `packages/docs-ui/src/shared/navigation/manualReferenceNavigation.test.ts`
  - `packages/docs-ui/src/en/navigation/navIcons.test.tsx` — iterates dynamically over `referenceTargetKinds` from `referenceTargets.generated.ts`; edit only if `presentation.icon` differs from `presentation.referenceKind` (`KIND_ICON_ALIASES`) or to add an explicit SVG render check for the new icon
  - `packages/site-config/src/sidebars/zh-CN/reference.test.ts` — add `<sidebarKey>` to `names`, and temporarily list it in the `translatedNames` exclusion until the first Chinese translation publishes (otherwise the non-empty sidebar assertion fails on `master` and `dev`)
- **Reference manifest & translation tests**:
  - `packages/docs-tooling/src/reference/translationManifest.test.ts` (`sidebarTargets` and sidebar loop)
  - `packages/docs-tooling/src/reference/translationManifest.integration.test.ts` (`referenceSidebarNames` and `navigationConfig`)
  - `scripts/translation/bootstrap-state.test.js`
  - `packages/docs-tooling/src/translation/candidates.test.ts`
  - `scripts/docs-workflow/translation-progress-state.test.js` and `scripts/docs-workflow/translation-publication-reconciliation.test.js` (optional new-group cases)
- **`shared-docs` tests (`shared-docs` manuals only)**:
  - `packages/docs-tooling/src/shared-docs/testing/group-layout.test.ts`
  - `packages/docs-tooling/src/shared-docs/testing/workflows.test.ts`
  - `packages/docs-tooling/src/shared-docs/testing/manual/build.test.ts`
- **Additional pinned group-list tests** (currently lag behind `rust` on `master`; update them when touched or during fixture cleanup):
  - `packages/docs-tooling/src/workflows/groups.test.ts`
  - `packages/docs-tooling/src/lark/revisionInventory.test.ts`
  - `scripts/translation/selection.test.js`
  - `scripts/docs-workflow/translation-publication-selection.test.js`

#### 1.4 Local verification before opening the PR

1. **Sandbox fetch + integrity validation (`shared-docs` manuals, required)**:
   Use a real path outside symlinks (on macOS use `/private/tmp/...`, never `/tmp`) and supply all three required environment variables (`DOCS_TOOLING_SHARED_UPSTREAM`, `DOCS_TOOLING_SHARED_SCRATCH`, and `IMAGE_BED_URL` — `packages/docs-tooling/src/cli.ts` fails closed if any is omitted):

   ```bash
   SANDBOX=/private/tmp/manual-sandbox-<manual>
   rm -rf "$SANDBOX" && mkdir -p "$SANDBOX/scratch"
   node scripts/docs-workflow/prepare-shared-upstream.js --group <manual> --output "$SANDBOX/upstream"
   DOCS_TOOLING_SHARED_UPSTREAM="$SANDBOX/upstream" \
   DOCS_TOOLING_SHARED_SCRATCH="$SANDBOX/scratch" \
   IMAGE_BED_URL="https://assets.zilliz.com/docs/zilliz_cloud_docs" \
   DOCS_BUILD_ENV=uat \
   pnpm docs-tooling publish-group --site en --group <manual> --stage fetch
   DOCS_TOOLING_SHARED_UPSTREAM="$SANDBOX/upstream" \
   DOCS_TOOLING_SHARED_SCRATCH="$SANDBOX/scratch" \
   IMAGE_BED_URL="https://assets.zilliz.com/docs/zilliz_cloud_docs" \
   DOCS_BUILD_ENV=uat \
   pnpm docs-tooling publish-group --site en --group <manual> --stage validate
   ```

   `--stage fetch` and `--stage validate` write only inside the gitignored `tmp/docs-tooling/` tree (they do not touch `content/` or `generated/`): primary staged output under `tmp/docs-tooling/en/<manual>/`, group validation attestation under `tmp/docs-tooling/en/groups/<manual>/`, and trusted publication anchor metadata under `tmp/docs-tooling/.publication-anchors/`. Inspect staged pages and `tmp/docs-tooling/en/<manual>/generated/en/sidebars/<sidebar>.sidebar.js` against your Phase 0 page count, nested directory structure, stripped `frontmatter.description` links, rewritten body relative links, and zero `link.traversal` / `product-names` findings. **Do not run `--stage publish` on a `master` worktree** (and never commit generated `content/` or `generated/` files); clean up with `rm -rf tmp/docs-tooling/en/<manual> tmp/docs-tooling/en/groups/<manual> "$SANDBOX"` (`tmp/docs-tooling/.publication-anchors/` is gitignored and shared across groups under `tmp/docs-tooling/`).

   If a verified upstream edge case genuinely requires a scoped integrity exception, register a hash-pinned entry in `config/publication-integrity-allowlist.json` (#1627, scoped per publication and kept separate from `migration/integrity-allowlist.json`).

2. **Drift checks and matrix selector**:

   ```bash
   pnpm check:reference-presentation
   pnpm check:reconciliation-policy
   pnpm check:lark-config
   pnpm check:localization-input-inventory
   pnpm test:for-change -- --base origin/master --head HEAD
   ```

   Fix any unmapped path in `scripts/docs-workflow/test-matrix.json` and `.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md` in the same PR.

3. **Run the selector command union plus required guards**:
   - Execute every command returned by `pnpm test:for-change` as printed, and for `node --test` entries invoke native `node --test` directly (avoid `npx --no-install`, which can fail silently and mask failures).
   - Also run:
     ```bash
     pnpm test:workflow-policy
     pnpm test:workflow-matrix
     pnpm test:replay:all
     pnpm typecheck
     node --test scripts/validate-generated-sidebars.test.js
     pnpm vitest run \
       packages/docs-tooling/src/manuals/ \
       packages/docs-tooling/src/reference/sidebarDerivation.test.ts \
       packages/docs-tooling/src/reference/translationManifest.test.ts \
       packages/docs-tooling/src/reference/translationManifest.integration.test.ts
     git diff --check
     ```
   - For **Lark Drive** manuals, also run `node --test scripts/docs-workflow/evidence-groups-contract.test.js` to verify `evidence-fetch-publication` parity (note: if stale legacy `node` patterns remain in `test-matrix.json`, inspect the output specifically for your new manual's three paths or clean the stale patterns in a dedicated PR).
   - **Grouped gate hygiene (`pnpm test:shared-docs`)**: do not run `git commit` or edit files in the worktree while the grouped gate is running (`Source identity changed during grouped gate`). Local 5s timeout flakes under heavy machine load can be confirmed serially; the CI grouped jobs are authoritative.
   - Local `pnpm build:en` / `pnpm build:zh-CN` on a `master` worktree validate static compilation only (missing dev-owned `rest-derivation.json` is expected outside `dev`).

4. **Sync-candidate replay (required for pinned-fragment generator manuals, recommended for every new manual)**:

   PR CI cannot catch the sync-only failure class: `master` ships no generated artifacts, and the sync workflow composes the `master`+`dev` candidate and materializes phase-1 publication outputs *before* its focused validation runs. Every tolerance keyed on "this file does not exist on this branch yet" inverts on the candidate, where phase 1 has just created the file. Replay the candidate in a throwaway worktree (real `pnpm install --frozen-lockfile`, never symlinked `node_modules` — see the worktree note in Phase 0):

   ```bash
   git worktree add .claude/worktrees/sync-replay origin/dev
   cd .claude/worktrees/sync-replay && pnpm install --frozen-lockfile
   git merge --no-edit <your-master-fix-branch>   # the exact master+fix merge candidate
   pnpm docs-tooling publish-group --site en --group <manual> --stage fetch
   pnpm docs-tooling publish-group --site en --group <manual> --stage validate
   pnpm docs-tooling publish-group --site en --group <manual> --stage publish
   git add -A content/en/reference/<manual> generated/en && git commit -m 'verify: stage phase-1 publication'
   pnpm docs-tooling reference-manifest --source content/en/reference --target content/zh-CN/reference --source-commit HEAD --write
   pnpm check:localization-input-inventory
   pnpm docs-tooling validate-revision-inventory --site en
   node --test scripts/docs-workflow/master-tooling-sync.test.js \
     scripts/docs-workflow/regenerate-sync-candidate.test.js \
     deploy/contracts/master-tooling-sync-workflow.test.mjs
   git status --porcelain   # only contract-declared reconcile paths may appear
   ```

   The Terraform P0 rollout (2026-12-10) failed the post-merge sync three consecutive times on surfaces PR CI reported green; see troubleshooting rows 10–12 for each root cause and fix. Delete the throwaway worktree when done (`git worktree remove .claude/worktrees/sync-replay`).

---

### Phase 2: Rollout sequence to `dev` and production

Run these steps strictly in order:

```text
1. Merge the Phase 1 PR to master
   -> push:master automatically triggers sync-master-tooling-to-dev.yml
2. Wait for the sync PR to pass full site-validation (site=all: en/ja + zh-CN builds and gates) and merge to dev
   -> record the merged master commit SHA as $TOOLING_SHA
3. Dispatch fetch-docs.yml artifact-only verification:
   group=<manual>, publish=false, tooling_ref=$TOOLING_SHA
4. Once green, dispatch first live publish to dev:
   group=<manual>, publish=true, tooling_ref=$TOOLING_SHA
5. Verify dev state and confirm the hourly translation-dispatcher picks up ja-JP and zh-CN-reference
6. Ship via the standard site release pipeline
```

**Publication timing**: `publish_ready` starts immediately after `prepare` and
publishes each unit in producer-completion FIFO order (`publication-coordinator.js`
polls ready units from the immutable selection), so publication interleaves with
still-running producers and `dev` advances earlier than the all-producers-first
behavior before the 2026-12-19 translation-handoff retirement. The `publish_ready`
360-minute timeout therefore includes producer wait time. Ordering is safe: each
unit publishes only after its own checkpoint artifact exists and validates.

Dispatch commands:

```bash
# Step 3: artifact-only verification (use --ref dev so the already sync-validated workflow definition runs)
gh workflow run fetch-docs.yml --repo zilliztech/zdoc --ref dev \
  -f group=<manual> \
  -f publish=false \
  -f tooling_ref=<MASTER_MERGE_SHA> \
  -f artifact_retention_days=7

# Step 4: first live publish to dev
gh workflow run fetch-docs.yml --repo zilliztech/zdoc --ref dev \
  -f group=<manual> \
  -f publish=true \
  -f tooling_ref=<MASTER_MERGE_SHA>
```

> `fetch-docs.yml`, `sync-master-tooling-to-dev.yml`, and `repair-fetch-dev.yml` share `concurrency.group: docs-production-dev` (`queue: max`). If another production run holds the lock, your dispatch waits in `pending`; do not cancel an active production run.

#### `dev` acceptance checklist (Step 5)

Run `git fetch origin master dev` and verify on `origin/dev`:

1. **Commit chain is complete**: both the manual's publish commit (`docs(<manual>): publish SDK reference`, or `docs(cli): publish CLI reference` for CLI) and `chore(i18n): reconcile Fetch Reference state` are present with no half-reconciled tail.
2. **English page count and spot checks**: `content/en/reference/api/<manual>/<manual>/` contains `expected generated pages + 1 landing page`; spot-check nested directory pages for preserved hierarchy, recursive sidebar categories, valid `slug` / `displayed_sidebar`, clean `frontmatter.description`, and preserved `./` body links.
3. **Generated sidebars, manifests, and inventory include the new manual**:
   - `generated/en/sidebars/<sidebar>.sidebar.js` (non-empty)
   - `generated/en/manifests/shared-manuals/<manual>.json` (`shared-docs`) or `generated/en/manifests/lark-revisions/<manual>.json` (Lark)
   - `generated/en/manifests/reference.json` (contains all `<manual>` records including the landing page)
   - `generated/zh-CN/manifests/reference-translations.json` (`pendingRecords` contains all `<manual>` records)
   - `generated/zh-CN/sidebars/<sidebar>.sidebar.js` (`module.exports = []` prior to first Chinese translation)
   - `deploy/contracts/localization-inputs.inventory.json` (lists `generated/en/sidebars/<sidebar>.sidebar.js`)
4. **Translation handoff smoke check** (dispatcher path; Fetch no longer hands off): from a checkout/worktree at the merged `origin/master` commit (the script reads both `refs/remotes/origin/master` and `refs/remotes/origin/dev`, plus local `workflowUnits.ts`), run:

   ```bash
   node scripts/docs-workflow/build-manual-translation-handoff.js \
     --repository . --source-branch dev --group <manual>
   ```

   Confirm both `ja-JP/<manual>` and `zh-CN-reference/<manual>` resolve a valid `sourceCheckpointSha`, then verify the next hourly `translation-dispatcher` run dispatches both targets and their first translation completeness receipt and reconciliation succeed.

---

### Phase 3: Post-launch follow-ups

- **Feishu-side entry links (outside `master`)**: update Chinese Guides home, en/zh `install-sdks`, en/zh `agents-and-prompts`, and Guides Base client-reference link rows.
- **After first Chinese translation lands**: remove `<sidebarKey>` from the `translatedNames` exclusion in `packages/site-config/src/sidebars/zh-CN/reference.test.ts`.
- **After production deployment**: refresh `deploy/contracts/{en,zh-CN}-redirect-target-routes.json` if new redirects or sitemap snapshots are needed.

---

### Troubleshooting index (lessons from the Rust greenfield rollout)

All twelve classes of failures below were fixed in `master` (#1593–#1650 for the Rust rollout, #2144–#2147 for the Terraform P0 rollout) and serve as a quick diagnostic reference if a regression or partial state recurs:

| # | Symptom | Root cause | Fix PR | Operational guidance |
|---|---|---|---|---|
| 1 | `sync` candidate `reference-manifest` fails on missing `generated/en/sidebars/<sidebar>.sidebar.js` | Full sidebar derivation did not skip unpublished manuals; `sidebarDerivation.test.ts` was unmapped | #1593 | Always run `sidebarDerivation` and `translationManifest` suites in Phase 1 |
| 2 | `fetch` `prepare` readiness gate fails in `content-groups.test.js` | Hardcoded group lists in `content-groups.test.js` / `group-paths.test.js` lagged `registry.ts` | #1595 | Update all Phase 1.3 pinned tests and run with native `node --test` |
| 3 | `produce` fails with `link.traversal` or flattens nested module directories | Relative links in opening prose leaked into `frontmatter.description` without rewriting; nested dirs were flattened | #1599, #1615, #1627 | Inspect staged output under `tmp/docs-tooling/en/<manual>/` (body vs. frontmatter) before touching upstream; atomic replace cleans up legacy flattened files on next fetch |
| 4 | `write-provenance.mjs` rejects untracked `generated/en/sidebars/<sidebar>.sidebar.js` | `candidateWorkspace` allowed modified sidebars only, not new untracked greenfield sidebars; 4 hardcoded lists were also missed | #1608, #1617, #1625 | No manual `dev` seeding needed; `restoreListParity.test.ts` and `validate-workflow-policy.test.js` now enforce shell/workflow parity at PR time |
| 5 | First `publish=true` fails in `reconcile_reference_state` with 1-file snapshot mismatch; re-running `fetch` hits `fatal: not a tree object` | `gitCommitSnapshot` checked working-tree disk via `existsSync` instead of target commit tree; `prepare` self-heal ran on shallow `fetch-depth: 1` | #1610, #1627 | If `dev` is ever stuck half-reconciled after `publish_ready`, run `gh workflow run repair-fetch-dev.yml --ref master -f target_branch=dev -f groups=<manual>` (uses `fetch-depth: 0`) instead of re-fetching |
| 6 | After `dev` reconciliation, `translation-dispatcher` fails with `Bootstrap state for <manual> is inconsistent: pending target is not absent` | First-pending groups outside `bootstrapCompletedGroups` hit a permanent one-generation anchor skew between checkpoint en manifest and tip zh pending records | #1616 | Pending and language-excluded anchor skew is now tolerated while `sourceHash` integrity remains enforced |
| 7 | First `translate:zh-CN-reference/<manual>` fails with `SDK/CLI completeness receipt target/group is invalid` | Hardcoded 6-group allowlists in `sdkCliCompletenessReceipt.js` and `reconciliation-policy.js` omitted new groups | #1637 | Derived from `workflowUnits.sdkCliGroupIds()` |
| 8 | First Chinese reference publication throws `Unsupported Chinese Reference reconciliation group` or progress tracking returns `null` | Hardcoded `SIDEBARS_BY_GROUP` and job-name regex in translation reconciliation/progress scripts | #1646 | Derived from `referenceSidebarsByGroup()` and `sdkGroupIds()` |
| 9 | New manual silently skipped by sidebar duplicate validation or translation deletion reconciliation (`manualForCandidate`) | Remaining hardcoded 5/6-group lists in `validate-generated-sidebars.js`, `reconciliation-policy.js`, `migrate-ja-publication-manifest.js`, and `schema.ts` | #1650 | All derived from `registry.ts` / `referenceOwnership.ts` / `workflowUnits.ts`; `validate-generated-sidebars` added to `test-matrix.json` |
| 10 | `sync` candidate regeneration: `Reference reconciliation changed paths outside its candidate-derived set: generated/en/sidebars/<manual>.sidebar.js` | Two producers wrote the same sidebar: phase 1's generator emitted a richer landing item (Docusaurus translation `key`, categories-declared label) while phase 2's `reference-manifest` rebuilt the landing from scratch (dropped `key`, relabeled from frontmatter). Only fires on the sync candidate — `master` ships no generated artifacts, so PR CI stays green | #2144 | Generator landing items must be byte-stable under `normalizeLandingDocument` (it now preserves an existing landing item's label and `key`); replay phase 1 + `reference-manifest` on a `dev`+`master` merge candidate (Phase 1.4 step 4) before merging a generator manual |
| 11 | `sync` focused candidate validation: `candidateDerivedPaths` deep-equal AssertionError in `deploy/contracts/master-tooling-sync-workflow.test.mjs` | The hardcoded pin list lagged the live contract: the new manual's paths went into `master-tooling-sync.json` but not the pin. The test reads the live contract, so it fails only where both change together — the PR skipped the contract selector union | #2146 | Run `pnpm test:for-change -- deploy/contracts/master-tooling-sync.json` for any contract path-list change; it maps to exactly this pin |
| 12 | `sync` focused candidate validation: `Revision inventory path is missing: generated/en/manifests/lark-revisions/<manual>.json` | The candidate's phase-1 regeneration materialized the new manual's sidebar, defeating the "registered but not yet fetched" sidebar-absence tolerance; a pinned-fragment generator manual has no fetch unit and no receipt pipeline, so no revision inventory can exist on any branch | #2147 | `validate-revision-inventory` skips pinned-fragment source types (`sourceType === 'terraform'` in `cli-main.ts`); a new generator source type must extend that skip. Wire precedent: the CLI P2 cutover (#1765) kept a minimal fetch unit (`source/cli-zh-CN`) precisely so its inventory kept being produced |

#### Field recovery notes

- **Transient GitHub API HTTP 502 or `pnpm/action-setup` timeout in `sync-master-tooling-to-dev.yml`**: the dispatch step polls the exact-candidate `site-validation` run with a bounded retry instead of `gh run watch`, so a single HTTP 502 no longer fails a sync whose validation succeeded. If the step still fails — the 90-minute wait budget expires, or the run finishes with any non-success conclusion (the step prints its failed jobs) — inspect that run before merging; when it did succeed, verify three SHA invariants before merging the sync PR manually with `gh pr merge <PR> --merge --delete-branch --match-head-commit <CANDIDATE_SHA>`: (1) current `origin/dev` HEAD equals the PR's `Dev baseline SHA`, (2) the PR's `headRefOid` (`<CANDIDATE_SHA>`) equals the `site-validation` run's `headSha`, and (3) `site-validation` concluded `success`. If a newer `sync` run is already in flight or merged, it supersedes earlier failed sync runs automatically.
- **`--ref dev` vs. `--ref master`**: `fetch-docs.yml` resolves its actual code and content from `tooling_ref`, `source_ref`, and `target_branch`; `--ref` selects only which workflow definition file runs. Prefer `--ref dev` (already validated by `sync` full `site-validation`) for normal dispatches, and use `--ref master` only when invoking `repair-fetch-dev.yml` to recover a broken `dev` state with a newly merged `master` fix.
- **Lock contention when repairing `dev`**: merging a fix PR to `master` immediately triggers `sync` on `docs-production-dev`. When `dev` is half-reconciled, let that first `sync` fail fast on `validate-reference` (close its orphan PR), allow the queued `repair-fetch-dev.yml` to reconcile `dev`, and then rerun `sync`.

---

### Convergence boundary (what remains intentionally explicit)

All core Fetch, Translation, and Sidebar-validation runtime consumers derive from `registry.ts`. Two categories remain intentionally outside that derivation:

- **Pre-install / dependency-free shells (all enforced by PR tests)**:
  1. `scripts/restore-generated-state.sh` (dependency-free bash) — guarded by `packages/docs-tooling/src/manuals/derive/restoreListParity.test.ts`.
  2. `.github/workflows/fetch-docs.yml` (`group` description and pre-install `case "$SELECTED_GROUP"` guard) — guarded by `scripts/validate-workflow-policy.test.js`.
  3. `SHARED_DOC_GROUPS` copies (`packages/docs-tooling/src/shared-docs/core/groups.ts`, `adapters/detect-groups.cjs`, `.github/workflows/shared-docs-lock.yml`) — guarded by `packages/docs-tooling/src/shared-docs/testing/workflows.test.ts` and `group-layout.test.ts`.
  4. Pinned test fixtures listed in Phase 1.3 — kept explicit as intentional change-detection guardrails.
- **Peripheral UI / bot lists outside the publication pipeline (no PR parity guard; audit manually)**:
  - `packages/docs-ui/src/shared/theme/DocSidebarItem/Link/index.tsx` (`SUBNAV_ENTRY_HREFS` still hardcodes 6 `/reference/*` entries and does not yet include `/reference/rust`).
  - `scripts/doc-publish-bot/bridgeWorkflows.js` (`SDK_ALLOWLIST`) and `scripts/doc-publish-bot/routerAgent.js` (update if the new SDK should be routed by `doc-publish-bot`).
