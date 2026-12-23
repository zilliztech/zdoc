# Sync locale-policy lockstep Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make "which locales a lane's sync publication regenerates" a declared, mechanically enforced lockstep with the sync contract, for all four cloud-only lanes.

**Architecture:** A new zero-dependency module owns the per-lane × per-locale derived-path groups and the targeted lane.yaml reader; `master-tooling-sync.js` derives its supported universe from the same groups; `regenerate-sync-candidate.js` computes active phases from each lane's declared `translation.publication_locales`; a new `check:sync-policy` guard asserts contract == active phases on every master PR and at sync time.

**Tech Stack:** Node.js (builtins only in the three sync-side scripts), ajv via the existing lane-config loader (schema change only), GitHub Actions wiring, node:test suites.

**Spec:** `.claude/specs/2026-12-23-sync-locale-policy-lockstep-design.md`

## Global Constraints

- `scripts/docs-workflow/regenerate-sync-candidate.js`, `sync-derived-paths.js`, `sync-policy.js` must require only `node:*` builtins and local `./` modules — no `ajv`, no `js-yaml` (the rehearsal job runs without workspace deps; #2625 CI regression).
- Dormant-state behavior is byte-identical: with today's declarations (rest `[zh-CN, ja-JP]`, cli `[zh-CN, ja-JP]`, terraform `[zh-CN]`, cloud-sdk `[zh-CN]`), the active derived-path set equals the current committed `candidateDerivedPaths` exactly.
- Error messages from the guard and the phase assert always name the lane, the locale, and the gate state.
- Every commit uses `git commit -s`; PR targets `master`; never merge before CI is fully green; never touch dev-owned content paths.
- Worktree: create under `.claude/worktrees/` from `origin/master` at execution time (branch `feat/sync-locale-policy-lockstep`).

## Review Focus

1. **Shared-docs lanes must still validate after the schema change** — six groups have `translation:` blocks but must not be forced to declare `publication_locales`. Pinned by the loader assertion added to `lane-doc-contract.test.js` in Task 3.
2. **Rehearsal zero-dep constraint** — a stray `require('ajv/...')` or `require('js-yaml')` in the three sync-side scripts breaks CI-only rehearsal. Pinned by the post-task grep step in Task 4/Task 5 and by CI itself.
3. **Legacy-contract normalization** (`allowLegacyCandidateDerivedPaths`) must fill with the *active* universe, not the full universe (a legacy contract must not start demanding dormant ja paths). Pinned in Task 2.
4. **`publication_locales` parse robustness** — inline flow style, block list style, trailing comments, CRLF, missing block (must throw, not silently deactivate). Pinned in Task 1 parser tests.
5. **Dormant byte-identity** — if the derived active set ever differs from the committed contract, every existing equality test must fail loudly. Pinned in Task 1 (contract oracle) and Task 2 (live equality).

---

### Task 1: `sync-derived-paths.js` — path groups, locale reader, derivation (pure, zero-dep)

**Files:**
- Create: `scripts/docs-workflow/sync-derived-paths.js`
- Test: `scripts/docs-workflow/sync-derived-paths.test.js`

**Interfaces:**
- Consumes: nothing (node builtins only).
- Produces (later tasks rely on these exact names):
  - `GENERATED_LANE_IDS` — `['rest','cli','terraform','cloud-sdk']`
  - `LANE_PUBLICATION_PATH_GROUPS` — `{rest: {en: [...], 'zh-CN': [...], 'ja-JP': [...]}, cli: {...same shape...}, terraform: {...same shape...}, 'cloud-sdk': {en: [...], 'zh-CN': [...]}}` (cloud-sdk has **no** `ja-JP` key yet — the wiring PR adds it)
  - `RECONCILE_DERIVED_PATHS` — `['deploy/contracts/localization-inputs.inventory.json','generated/en/manifests/reference.json','generated/zh-CN/manifests/reference-translations.json']`
  - `lanePublicationLocales({cwd, laneId, laneYaml})` → `string[]` — targeted read of `translation.publication_locales` from `packages/docs-tooling/src/reference/<laneId>/lane.yaml`; throws `CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE` when the file/block is missing
  - `activeDerivedPaths({cwd, publicationLocales})` → sorted `string[]` — en groups + per-lane groups for declared locales + reconcile; `publicationLocales` is an injectable `{rest:[...], cli:[...], terraform:[...], 'cloud-sdk':[...]}` map, resolved from lane.yaml when omitted
  - `allDerivedPaths()` → sorted `string[]` — every group of every lane + reconcile

Path group contents (moved verbatim from today's lists in `regenerate-sync-candidate.js`):

- rest — en: `content/en/reference/api/restful/restful`, `generated/en/manifests/rest-derivation.json`, `generated/en/sidebars/restful.sidebar.js`; zh-CN: `content/zh-CN/reference/api/restful/restful`, `generated/zh-CN/manifests/rest-derivation.json`, `generated/zh-CN/sidebars/restful.sidebar.js`; ja-JP: `generated/ja-JP/manifests/rest-derivation.json`, `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/api/restful/restful`
- cli — en: `content/en/reference/cli/cli`, `generated/en/manifests/cli-derivation.json`, `generated/en/sidebars/cli.sidebar.js`; zh-CN: `content/zh-CN/reference/cli/cli`, `generated/zh-CN/manifests/cli-derivation.json`, `generated/zh-CN/sidebars/cli.sidebar.js`; ja-JP: `generated/ja-JP/manifests/cli-derivation.json`, `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cli/cli`
- terraform — en: `content/en/reference/terraform`, `generated/en/manifests/terraform-derivation.json`, `generated/en/sidebars/terraform.sidebar.js`; zh-CN: `content/zh-CN/reference/terraform`, `generated/zh-CN/manifests/terraform-derivation.json`, `generated/zh-CN/sidebars/terraform.sidebar.js`; ja-JP: `generated/ja-JP/manifests/terraform-derivation.json`, `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform`
- cloud-sdk — en: `content/en/reference/cloud-sdk`, `generated/en/manifests/cloud-sdk-derivation.json`, `generated/en/sidebars/cloud-sdk.sidebar.js`; zh-CN: `content/zh-CN/reference/cloud-sdk`, `generated/zh-CN/manifests/cloud-sdk-derivation.json`, `generated/zh-CN/sidebars/cloud-sdk.sidebar.js`

- [ ] **Step 1: Write the failing tests** in `sync-derived-paths.test.js` (node:test):

```js
const {loadContract} = require('./master-tooling-sync');
const contract = loadContract({cwd: repositoryRoot});   // repositoryRoot = path.resolve(__dirname, '../..')

test('active paths with the committed declarations equal the contract exactly', () => {
  const active = activeDerivedPaths({publicationLocales: {
    rest: ['zh-CN', 'ja-JP'], cli: ['zh-CN', 'ja-JP'], terraform: ['zh-CN'], 'cloud-sdk': ['zh-CN'],
  }});
  assert.deepEqual(active, [...contract.candidateDerivedPaths].sort());
});

test('the full universe exceeds the dormant contract by exactly the two terraform ja paths', () => {
  const delta = allDerivedPaths().filter(p => !contract.candidateDerivedPaths.includes(p)).sort();
  assert.deepEqual(delta, [
    'generated/ja-JP/manifests/terraform-derivation.json',
    'i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform',
  ]);
});

test('the reader parses block style, inline style, comments and CRLF, and throws on a missing block', () => {
  const blockYaml = 'translation:\n  primary: zh-CN\n  publication_locales:\n    - zh-CN\n    - ja-JP\n  pipeline: shared-translation\ngate:\n  apply: fail-closed\n';
  assert.deepEqual(lanePublicationLocales({laneYaml: blockYaml, laneId: 'x'}), ['zh-CN', 'ja-JP']);
  assert.deepEqual(lanePublicationLocales({laneYaml: 'translation:\r\n  publication_locales: [zh-CN]\r\n', laneId: 'x'}), ['zh-CN']);
  assert.deepEqual(lanePublicationLocales({laneYaml: 'translation:\n  primary: zh-CN\n# publication_locales: [ja-JP]\n', laneId: 'x'}), null,
    'commented declarations are not declarations');
  assert.throws(() => lanePublicationLocales({laneYaml: 'source:\n  adapter: x\n', laneId: 'x'}), /CLOUD_SYNC_PUBLICATION_LOCALES_UNREADABLE/);
});
```

- [ ] **Step 2: Run to verify failure** — `node --test scripts/docs-workflow/sync-derived-paths.test.js` → FAIL (module not found).
- [ ] **Step 3: Implement the module.** Generalize the #2625 targeted scan (`laneTranslationLocales`) into `lanePublicationLocales` reading `publication_locales:` instead of `locales:`; keep the same block/inline/comment handling. Derivation is pure set arithmetic over the groups; en groups are always active.
- [ ] **Step 4: Run to verify pass** — same command → PASS. Also grep the new file: `grep -nE "require\\('(?!node:)" scripts/docs-workflow/sync-derived-paths.js` must only match `./`-relative or `node:` requires (no ajv/js-yaml).
- [ ] **Step 5: Commit** — `git add scripts/docs-workflow/sync-derived-paths.js scripts/docs-workflow/sync-derived-paths.test.js && git commit -s -m "feat(sync): declare per-lane per-locale derived-path groups"`.

### Task 2: `master-tooling-sync.js` — derive the supported universe

**Files:**
- Modify: `scripts/docs-workflow/master-tooling-sync.js` (remove the static `SUPPORTED_CANDIDATE_DERIVED_PATHS` array; import `allDerivedPaths`/`activeDerivedPaths` from `./sync-derived-paths` — no cycle: sync-derived-paths imports nothing from master-tooling-sync)
- Test: `scripts/docs-workflow/master-tooling-sync.test.js`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces: `validateContract` accepts exactly `activeDerivedPaths()` (live lanes) and rejects anything outside `allDerivedPaths()`; the legacy fill (`allowLegacyCandidateDerivedPaths`) uses the **active** universe; a `supportedCandidateDerivedPaths()` helper is exported for tests.

- [ ] **Step 1: Update the failing assertions** in `master-tooling-sync.test.js`:

```js
assert.deepEqual([...contract.candidateDerivedPaths].sort(), supportedCandidateDerivedPaths());   // == active live universe
```

Layering note: `validateContract` keeps only the **structural** subset check (every declared path ∈ `allDerivedPaths()`); the *active* equality is enforced by `assertPhasesMatchContract` (Task 4) and `check:sync-policy` (Task 5), not at contract-parse time — a contract carrying a dormant lane's paths parses fine and fails at the policy layer with the directional message. The existing rejection tests (unknown path, duplicates, unsafe path, overlap) stay unchanged.

- [ ] **Step 2: Run** `node --test scripts/docs-workflow/master-tooling-sync.test.js` → FAIL (name not defined).
- [ ] **Step 3: Implement** — replace the static array with `supportedCandidateDerivedPaths()` (calls `activeDerivedPaths({cwd})`); `validateContract`'s subset check compares against `allDerivedPaths()`; legacy fill uses `supportedCandidateDerivedPaths()`.
- [ ] **Step 4: Run** → PASS (all pre-existing tests in the file must pass unchanged except the two updated assertions).
- [ ] **Step 5: Commit** — `git commit -s -m "feat(sync): derive the supported candidate-derived universe from lane groups"`.

### Task 3: schema + four lane.yaml files declare `publication_locales`

**Files:**
- Modify: `packages/docs-tooling/src/reference/common/upstream/lane.schema.json` — inside `properties.translation` define `publication_locales` (`array`, `items: {enum: ['zh-CN','ja-JP']}`, `minItems: 1`, uniqueItems); add root-level `allOf: [{if: {properties: {id: {enum: ['rest','cli','terraform','cloud-sdk']}}}, then: {properties: {translation: {required: ['publication_locales']}}}}]` so the six shared-docs lanes stay untouched.
- Modify: the four lane.yaml files — `translation.publication_locales`: rest `[zh-CN, ja-JP]`, cli `[zh-CN, ja-JP]`, terraform `[zh-CN]`, cloud-sdk `[zh-CN]`.
- Test: `scripts/docs-workflow/lane-doc-contract.test.js` (extend).

**Interfaces:**
- Consumes: Task 1 reader semantics.
- Produces: the committed declarations the guard and the derivation read.

- [ ] **Step 1: Extend `lane-doc-contract.test.js`** with:

```js
test('generated lanes declare publication_locales; shared-docs lanes are not required to', () => {
  for (const laneId of ['rest', 'cli', 'terraform', 'cloud-sdk']) {
    const config = loadLaneConfig(laneConfigPath(laneId));      // already used by this suite
    assert.deepEqual(config.translation.publication_locales.length >= 1, true, laneId);
  }
  for (const groupId of ['node', 'cpp', 'python', 'java', 'go', 'rust']) {
    const config = loadLaneConfig(laneConfigPath(groupId));     // must still load — schema regression guard
    assert.ok(config.id);
  }
});
```

- [ ] **Step 2: Run** `pnpm test:lane-doc-contract` → FAIL (property missing).
- [ ] **Step 3: Implement** the schema change and the four lane.yaml edits exactly as declared above.
- [ ] **Step 4: Run** → PASS. Also `pnpm test:workflow-policy` (lane mutations fixtures) must stay green.
- [ ] **Step 5: Commit** — `git commit -s -m "feat(lanes): declare translation.publication_locales for the generated reference lanes"`.

### Task 4: `regenerate-sync-candidate.js` — generic lane-gated phases

**Files:**
- Modify: `scripts/docs-workflow/regenerate-sync-candidate.js`
- Test: `scripts/docs-workflow/regenerate-sync-candidate.test.js`

**Interfaces:**
- Consumes: Task 1 exports; Task 3 declarations.
- Produces: `assertPhasesMatchContract(contract, {publicationLocales, supported})` and `regenerateSyncCandidate({..., publicationLocales})` — both fail closed with messages naming lane, locale, state; the four per-lane static arrays and the `terraformJaPublicationEnabled`/`effectiveTerraformDerivedPaths`/`TERRAFORM_JA_DERIVED_PATHS`/`laneTranslationLocales` one-off names are **removed**; `rehearse-sync-candidate.js` keeps working (it imports only `regenerateSyncCandidate`/`worktreeChanges` — verified).

- [ ] **Step 1: Rewrite the #2625-era tests** to the generic model:

```js
test('phase partition follows the live publication declarations', () => {
  assert.deepEqual(activeDerivedPaths(), [...contract.candidateDerivedPaths].sort());
});
test('a declared ja path while terraform publication_locales lacks ja fails naming lane and locale', () => {
  const jaContract = {...contract, candidateDerivedPaths: [...contract.candidateDerivedPaths, ...LANE_PUBLICATION_PATH_GROUPS.terraform['ja-JP']].sort()};
  assert.throws(() => assertPhasesMatchContract(jaContract), /terraform.*ja-JP/);
});
test('activating terraform ja without the contract entries fails the other direction', () => {
  assert.throws(() => assertPhasesMatchContract(contract, {publicationLocales: {...live, terraform: ['zh-CN', 'ja-JP']}}), /terraform.*ja-JP/);
});
test('cloud-sdk has no ja group until its wiring PR adds one', () => {
  assert.equal('ja-JP' in LANE_PUBLICATION_PATH_GROUPS['cloud-sdk'], false);
});
```

Keep the existing incident regressions' spirit (dormant default pinned; injectable `supported` for the post-flip equality branch) expressed through the new names.

- [ ] **Step 2: Run** → FAIL (old names gone).
- [ ] **Step 3: Implement** — phase computation = `activeDerivedPaths({publicationLocales})` + `RECONCILE_DERIVED_PATHS`; `assertPhasesMatchContract` keeps the three-way lockstep (active ⊆ all == contract) with messages like `Contract candidateDerivedPaths must declare exactly the publication-gated regeneration phases (terraform: ja-JP on)`. `generatedPaths` in `regenerateSyncCandidate` uses the same active set.
- [ ] **Step 4: Run** → PASS; grep for forbidden requires; `node --test scripts/docs-workflow/rehearse-sync-candidate.test.js` green.
- [ ] **Step 5: Commit** — `git commit -s -m "feat(sync): drive regeneration phases from declared publication locales"`.

### Task 5: `check:sync-policy` guard

**Files:**
- Create: `scripts/docs-workflow/sync-policy.js` (CLI: `--check` default; `--cwd` override)
- Modify: `package.json` — `"check:sync-policy": "node scripts/docs-workflow/sync-policy.js --check"`
- Test: `scripts/docs-workflow/sync-policy.test.js`

**Interfaces:**
- Consumes: Task 1/2 exports (`loadContract`, `activeDerivedPaths`, `allDerivedPaths`, `lanePublicationLocales`).
- Produces: exit 0 + one summary line when contract == active; exit 1 with directional drift lines: `DRIFT declared-not-generated: <path> (<lane> <locale>)` / `DRIFT generated-not-declared: <path> (<lane> <locale>)`.

- [ ] **Step 1: Write failing tests** — live repo green via injectables; a temp-cwd fixture with the terraform ja contract entry added produces exactly one `declared-not-generated` line; with `publicationLocales` overridden to add ja but contract unchanged produces `generated-not-declared`. (Both injectables: `{cwd, contract, publicationLocales}`.)
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** (thin CLI over the same primitives; no third-party requires). **Step 4: Run** → PASS; `pnpm check:sync-policy` exits 0 on the live repo.
- [ ] **Step 5: Commit** — `git commit -s -m "feat(sync): add check:sync-policy contract/locale lockstep guard"`.

### Task 6: CI + matrix wiring

**Files:**
- Modify: `.github/workflows/site-validation.yml` — add `- run: pnpm check:sync-policy` directly after the `check:reconciliation-policy` step (~line 242).
- Modify: `scripts/docs-workflow/test-matrix.json` + `.claude/specs/2026-08-31-docs-workflow-code-test-matrix.md` — map the new paths (`sync-derived-paths.js/.test.js`, `sync-policy.js/.test.js`) into the `master-dev-sync-and-ownership` area and ensure `packages/docs-tooling/src/reference/*/lane.yaml` + `lane.schema.json` changes select `check:sync-policy` + `test:lane-doc-contract`; update the area reason.

- [ ] **Step 1: Make the edits.**
- [ ] **Step 2: Verify** — `pnpm test:workflow-matrix` PASS; `pnpm test:for-change -- scripts/docs-workflow/sync-derived-paths.js packages/docs-tooling/src/reference/terraform/lane.yaml packages/docs-tooling/src/reference/common/upstream/lane.schema.json deploy/contracts/master-tooling-sync.json` includes `check:sync-policy` in the union (no unmapped path — a matrix gap must be fixed in this PR).
- [ ] **Step 3: Lint** — `pnpm exec actionlint .github/workflows/site-validation.yml`.
- [ ] **Step 4: Commit** — `git commit -s -m "ci(sync): run check:sync-policy on master PRs and map the policy surfaces"`.

### Task 7: Runbook + README

**Files:**
- Modify: `README.md` (master→dev sync area) — short "Locale activation lockstep" subsection: to activate a lane locale, land ONE reviewed PR with (1) `translation.publication_locales` updated in that lane's `lane.yaml`, (2) the locale's paths added under `candidateDerivedPaths`; `check:sync-policy` green proves the lockstep; supported derives automatically. Plus the warning: **content/zh/ja state inspection must run against dev or a sync candidate — master's content trees are stale dev-owned leftovers.**
- Modify: `runbook/terraform-reference-pipeline.md` — the ja activation checklist now lists `publication_locales` + contract entries and links the README subsection.
- Modify: `runbook/cloud-sdk-reference-pipeline.md` — one pointer: the ja wiring PR adds cloud-sdk's ja group + flip per the same checklist.

- [ ] **Step 1: Make the edits.** **Step 2:** `pnpm test:lane-doc-contract` (docs↔config consistency) PASS. **Step 3:** `git diff --check` clean. **Step 4: Commit** — `git commit -s -m "docs(sync): document the locale activation lockstep and the dev-branch content rule"`.

### Task 8: Full gates, PR, sync acceptance

- [ ] **Step 1:** `pnpm test:for-change -- <every changed path>` — run the full returned union; expected green: lane-doc-contract 6+, master-tooling-sync + regenerate-sync-candidate + rehearse suites, sync-derived-paths, sync-policy, workflow-matrix, workflow-policy 142+, replay:contract 9+, `pnpm typecheck`, actionlint, `git diff --check`. `test:replay:all` may show the 3 known pre-existing local translation-FIFO failures (identical on pristine base; CI authoritative).
- [ ] **Step 2:** push, open PR to `master`, watch CI (statusCheckRollup, not `gh pr checks` text).
- [ ] **Step 3:** merge on green (`--squash --delete-branch`); watch the triggered `sync-master-tooling-to-dev.yml` run to `success` and confirm the merge SHA lands in `origin/dev` — this is the acceptance proof that the lockstep holds end to end.
