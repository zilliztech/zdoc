# Cloud SDK reference

Generated reference for the `zilliz-sdk` Python package (the `ZillizCloudClient`
cloud SDK — **not** pymilvus), produced from in-repo fragments under `meta/` by
a deterministic generator (`cloudSdkGen.js`). This is the cloud-sdk lane of
design 13 §5 and the initiation design 15: the same architecture as the REST,
CLI and Terraform references (fragments + generator + pin + parity/drift
gates), with the pinned SDK source as the capability truth.

## Status (2026-12-16)

- **P0 landed:** the vendored reflection+AST extractor
  (`python/extract_sdk_skeleton.py`), the release-tag lock
  (`meta/upstream/cloud-sdk-upstream-lock.json`, pin `zilliz-sdk-v0.1.2`,
  peeled `ec51f7a26c…`), the committed skeleton, 43 client hub fragments + 451 method fragments + the
  landing fragment (451 methods, 144 computed rest anchors), the generator,
  the parity suite, and the manual registry wiring (`navOrder: 1` — first
  entry of the "API & SDK" dropdown — whole manual staged on the NEXT release
  channel like terraform P0). The 495
  generated pages (landing + 43 client hubs + 451 method pages), the sidebar and the revision inventory seed are dev-owned
  publication state: NOT committed on master — the first
  `fetch-docs.yml --group cloud-sdk` dispatch after the master→dev tooling
  sync publishes them. Reviewers reproduce the full page set locally with the
  generation command below.
- **P1 landed (2026-12-17):** the read-only upstream loop.
  `.github/workflows/cloud-sdk-upstream-drift-watchdog.yml` runs daily
  (`57 5 * * *`, disjoint from REST `17 4`, CLI `43 4`, Terraform `31 5`) with
  `contents: read`. The scan compares the newest stable `zilliz-sdk-v*` tag on
  the private monorepo against the pin (pre-releases are report info only); an
  `always()` reproducibility gate then sparse-checks out the pinned commit
  with `http.extraHeader` authentication, re-runs the vendored extractor, and
  requires the committed skeleton to match byte-for-byte (`CLOUD_SDK_SKELETON_STALE`
  otherwise). The gate fetches the pinned commit by SHA, so it cannot see a
  moved tag; the scan does: it compares the pin tag's peeled commit from the
  tag listing with the lock and fails the scan as
  `CLOUD_SDK_UPSTREAM_PIN_TAG_MOVED` (re-pointed) or
  `CLOUD_SDK_UPSTREAM_PIN_TAG_MISSING` (deleted); a truncated listing records
  `pinTag.state: unverified` instead. Any gate failure (pin mismatch, checkout,
  extraction) still writes `skeleton-verify.json`/`.md` with `status: error`,
  and the step summary appends each evidence fragment independently.
  Drift exits 0 and rides the report artifact + step summary (design 14
  §3.3). At P1 the dispatch step was a **pinned shadow**: the plan was always
  computed with the kill switch forced on and nothing dispatched, because the
  refresh workflow did not exist until P2. The lane was deliberately **not
  registered** in `common/upstream/lanes.js` at P1 — registration obliges a
  refresh workflow by lane-contract (design 14 §5), so P1 used a local lane
  descriptor and its own workflow shape test, both retired at P2 when the
  shared contract took over (the Terraform P1 precedent). First real-run
  evidence (2026-12-17): scan `no-drift` (pin 0.1.2 = newest stable) and the
  full gate verified the committed skeleton against the pinned
  `ec51f7a` checkout.
- **P2 landed (2026-12-17): the refresh lane and the shared-loop
  registration.** `cloud-sdk` is registered in `common/upstream/lanes.js`
  (kill switch `CLOUD_SDK_UPSTREAM_AUTO_REFRESH_DISABLED`, dispatch PAT
  `REST_UPSTREAM_REFRESH_PAT`, the CLI lane's private-token fallback chain),
  so the shared `lane-contract.test.js` asserts both workflows and the P1
  shadow dispatch is live: the watchdog's dispatch step turns the report into
  a validated plan v2 (single-flight, 24h failure backoff, TOCTOU re-read of
  the master lock) and dispatches `cloud-sdk-upstream-refresh.yml` unless the
  kill-switch repo variable is set or the PAT is missing.
  `.github/workflows/cloud-sdk-upstream-refresh.yml` (dispatch-only:
  `source` / `release` / `base_ref` / `draft_pr`) runs
  `scripts/cloud-sdk-upstream/refresh.js --apply`: resolve the target stable
  tag, sparse-check out its commit through the same extraction path as the
  reproducibility gate (`extractSourceSkeleton`), diff the skeleton
  semantically (services by mount, methods by `<mount>#<name>`, mechanical
  changes apart from docstring-only ones, page set = client set (every
  client owns a hub and its method pages), computed REST anchors gained/lost), then regenerate the meta tree in a staging
  directory — bootstrap fragments + inventory, mirror the narrative layer
  (titles, sidebar order, summaries, per-page `nextChannel`; the landing's
  title and summary too) onto surviving hub and method pages and number new
  pages after the last surviving one (the fragment inventory's order column
  is rewritten with them; overlay and provenance keys for pages, methods or
  parameters the release removed are dropped so the fail-closed loaders do
  not reject the staged tree; surviving reviewed entries stay, and new pages
  remain absent until curation/translation. The staged tree is then checked
  by the fragment loader, the inventory contract, parity and the generator
  before anything is installed) — and only then install
  fragments, inventory, skeleton and (last) the lock together. Between the
  narrative mirror and those gates sits the optional agent describe + triage
  stage (`upstream/cloudSdkNarrativeAgent.js`, plan
  `.claude/plans/2026-12-19-cloud-sdk-upstream-refresh-agent-integration.md`,
  default off and network-free until a gateway client is injected):
  a deterministic candidate table covers only the nodes this refresh
  produced (seeded hubs, seeded methods, new visible params, and
  report-only proposals for preserved summaries whose upstream docstring
  changed); the model answers in closed JSON against
  `contracts/cloud-sdk-agent-decisions.schema.json`, keyed by candidate ids
  only, with upstream docstrings delimited as data; deterministic prose
  rules and the strict AST example gate (the `strict` addendum over the
  shared `cloudSdkExamples.checkExamples`) run before anything is written;
  the applier writes only `summary`, `example` and
  `params[i].description` on new nodes; every failure degrades per item to
  the seeder defaults and lands in the `Agent stage` section of
  `refresh-plan.md`, while a mechanical drift of the staged tree
  (`CLOUD_SDK_AGENT_MECHANICAL_DRIFT`) or a wiring error fails the run.
  With the stage off, `refresh-plan.md` and the installed tree are
  byte-identical to a run without it. The diff (and
  the mirror after it) must start from the pinned skeleton: a committed
  skeleton naming another commit fails closed as
  `CLOUD_SDK_UPSTREAM_BASELINE_INCONSISTENT` (an identity check only — a
  committed skeleton whose content is stale is the watchdog gate's
  `CLOUD_SDK_SKELETON_STALE`). A pin bump never flips a release channel and
  never rewrites reviewed prose. `refresh-plan.md` lists the
  nodes seeded from a docstring and the preserved summaries whose upstream
  docstring changed, so a reviewer knows exactly what to curate or re-read. A
  current pin is a no-op; a newer release becomes one draft PR
  (`refresh-plan.md` is the
  PR body) delivered with GITHUB_TOKEN as `github-actions[bot]`, with the
  validation workflows dispatched explicitly. The workflow's staging step is
  the last gate before the commit: it refuses any write outside the lane's
  meta tree, a fragment the ignore rules kept out of the commit, and a
  whitespace error. The published pages, sidebar
  and derivation manifest are dev-owned publication state: the refresh only
  proves they generate, the master→dev sync regenerates them.
- **P3 landed (2026-12-20):** the zh-CN overlay flip. `meta/i18n/zh-CN.json`
  carries all 495 page summaries under `summaries` (keyed by page slug,
  including the 451 method pages — the single source per D8); the manual
  publishes zh-CN via the `chineseTranslation` source, the fetch pipeline
  regenerates `content/zh-CN/reference/cloud-sdk` from the same fragments and
  the master→dev sync owns/regenerates the zh sidebar, manifest and pages.
  ja-JP publication is already enabled under `translation.overlay.scope: full`
  and stays coupled to reviewed English plus both locale overlays.
- **PR-8a / US-08B landed (2026-12-21):** cloud-sdk zh-CN `summaries` land in
  the same refresh/PR as English through the shared translation stage
  (`common/upstream/translation-stage.js`) and shared D6 provider chain
  (`AGENTIC_*`/`DEEPSEEK_*` fallback). `upstream/cloudSdkTranslation.js`
  supplies the key model — one `summaries[slug]` per page, method pages
  included, never `methodSummaries` — and validates placeholders/code tokens
  through the stage hook. Existing reviewed entries are preserved; new or
  changed keys are written back to the staged overlay with an optional
  `meta/i18n/zh-CN.provenance.json` source-hash sidecar. `report` mode makes
  zero calls, writes nothing to the meta tree and emits the exact
  `translation-pending.json` list with `CLOUD_SDK_TRANSLATION_PENDING`;
  `stage`/`publish` fail closed when any summary remains pending. `apply`
  installs the mechanical pin bump so the refresh workflow can open a Draft PR;
  merge and publication stay fail-closed until the pending keys are filled.
  The staging smoke generates both `en` and `zh-CN` when translations are
  complete, and English only when apply still has pending keys. The publication
  contract validates completeness per
  page and per method from `summaries` (missing overlay still
  `CLOUD_SDK_TRANSLATION_MISSING`, legacy `methodSummaries` ignored), and the
  refresh CLI accepts `--mode report|stage|apply` plus translation-stage flags.
  The P3b full-body schema/validator/generator landed offline in PR-7 below;
  examples, titles, sidebar labels and static UI labels stay invariant.
- **PR-7 (offline P3b translation contract):** the overlay schema now covers
  every narrative field except examples — `summaries` (the D8 single source),
  curated `docstrings` keyed by stable page identity, `paramDescriptions`
  keyed by `<mount>#<name>` + visible parameter, and the shared
  `transportParameters` prose — for `zh-CN` and `ja-JP`
  (`contracts/cloud-sdk-translation-overlay.schema.json`). The legacy
  summary-only shape stays readable and the default scope still renders
  byte-identically. Only merged reviewed English (`meta/i18n/en.json` with
  reviewed provenance; an optional `meta/i18n/en.provenance.json` can mark
  `seed`/`agent_proposed` entries) is a translation source: missing curation
  or non-reviewed English is reported as `pending-english-review` and blocks
  `stage`/`apply`/`publish` for changed fields. `cloudSdkTranslationContract.js`
  performs the deterministic completeness evaluation; the translation adapter
  writes section-keyed provenance (`summary:`, `docstring:`, `param:`,
  `transportParameters`) with `sourceHash`, `sourceKind` and stale detection
  (`contracts/cloud-sdk-translation-provenance.schema.json`), grouped pending
  sections (`translation-pending.json`, plus `translation-pending.ja-JP.json`
  in multi-locale runs) and the shared translation stage accepts `ja-JP`
  beside its `zh-CN` default. `cloudSdkGen` renders localized prose for both
  locales when `translationScope: 'full'` (ja-JP output root
  `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk`)
  and fails closed on missing reviewed English, translations or provenance;
  derivation manifests hash `i18n/*.json` and `i18n/*.provenance.json`.
  No model call is enabled by this contract; the refresh CLI exposes
  `--translation-scope summaries|full` and `--translation-locales`
  (`CLOUD_SDK_TRANSLATION_SCOPE`/`CLOUD_SDK_TRANSLATION_LOCALES`) with the
  lane config scope as the default.

- **PR-8 (production enablement wiring, still zero live calls):** the P3b
  run controls are wired end to end but stay **off unless explicitly
  configured**. The enablement switch (`--p3b-translation` flag >
  `CLOUD_SDK_P3B_TRANSLATION_ENABLED` env/var > lane
  `translation.p3b.enabled`) activates the full scope for one run and
  defaults the locale set to zh-CN + ja-JP (H.13/H.14); an explicit non-full
  scope together with the switch is a conflict error, and the off state keeps
  the legacy summaries-only behavior byte-identical. Per-lane limits —
  `max_items` (deterministic prefix + pending overflow), `budget_usd`
  (per-run cost cap on the shared D6 account; no committed budget, so a real
  paid run needs an explicit per-dispatch value), `deadline_ms`,
  `max_concurrency`, `retry_attempts`/`retry_delay_ms` and `overflow` —
  resolve with flag > env var > lane-config precedence and fail closed on
  invalid values. The deterministic pilot scope (`pilot.sections` /
  `pilot.page_slugs`, e.g. one client hub or only the transport section) is
  shared by the translation stage, the refresh gate, the generator
  completeness gate and the render-time resolver: a pilot run translates and
  requires exactly its declared subset while out-of-scope fields keep their
  published localized bytes (or render their English source when none exists
  yet), and out-of-scope overlay/provenance entries are preserved verbatim on
  apply. `--translation-replay <artifact>` re-validates a recorded
  translation decisions JSONL at zero cost. The refresh workflow exposes
  validated dispatch inputs (`translation_p3b`, `translation_max_items`,
  `translation_budget_usd`, `translation_pilot_sections`,
  `translation_pilot_page_slugs`). ja-JP publication is activation-gated on
  the same lane scope flip: while `translation.overlay.scope: full` is
  committed, the English site publication also owns
  `i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/cloud-sdk` and
  `generated/ja-JP/manifests/cloud-sdk-derivation.json` (see
  `runbook/cloud-sdk-reference-pipeline.md` for the activation checklist).
  Tests use fake/injected clients only; no real provider call, pilot run or
  cost authorization happens in tests or CI.

- **PR-2 landed (2026-12-21, offline fake-client only): English prose polish
  agent stage.** `upstream/cloudSdkEnglishPolishAgent.js` runs on the shared
  agent runtime/provider (`common/upstream/agent-runtime.js`,
  `agent-provider.js`, production schemas) with a closed candidate input
  schema (`contracts/cloud-sdk-english-polish-input.schema.json`), a closed
  decision schema (`contracts/cloud-sdk-english-polish-decisions.schema.json`),
  default mode `off`, modes `proposals|apply`, limits/budget/deadline/
  max-items/partial overflow/replay (`--agent-decisions`)/missing-key degrade,
  and run artifacts (`agent-candidates.json`, `agent-report.json`,
  `agent-decisions.jsonl`, `english-polish.proposals.json`). Candidates cover
  page summaries, curated method/hub docstrings and visible parameter
  descriptions only — never `title`/`h1`/`sidebarLabel`, examples, synopsis,
  static labels, plumbing parameters, the mechanical fragment `docstring`
  field or shared `meta/fragments/transport-parameters.md` prose. The
  deterministic validator (`upstream/cloudSdkEnglishPolishValidator.js`,
  outside the model) enforces source hashes, MDX safety, code-span/link and
  placeholder protection and fact-token grounding (numbers, identifiers,
  endpoints, HTTP methods, enums, URLs); invented facts or unknown fields fail
  closed and degrade that item to pending. The agent is proposal-only and can
  never emit `reviewed`: `apply` writes only the isolated staged tree's
  non-reviewed proposal channel `meta/i18n/en.proposals.json` (strict schema
  `contracts/cloud-sdk-english-proposals.schema.json`, every entry
  `provenance: agent_proposed`) and appends final outcomes to canonical
  `meta/upstream/decisions.jsonl`; the renderer, parity gate and derivation
  manifest ignore the proposal channel, so output stays byte-identical until a
  human review PR explicitly promotes entries into reviewed `meta/i18n/en.json`
  via `promoteEnglishProposals` / `english-polish.js --promote`. The refresh
  lane accepts an optional `englishPolishMode` hook (default `off`, byte-
  identical when off) and renders proposals/pending; the optional dispatch-only
  `.github/workflows/cloud-sdk-english-curation.yml` (default off via
  `CLOUD_SDK_ENGLISH_POLISH_MODE`, inputs `max_items`/`candidate_set`/`paths`,
  vars `CLOUD_SDK_ENGLISH_POLISH_MAX_ITEMS`/`_CANDIDATE_SET`/`_PATHS`) opens a
  Draft PR with only the proposal channel + decisions store for human review.
  Tests inject fake clients only (zero network/paid calls).
- **US-11 landed (2026-12-21): agent completeness + fixture decoupling.**
  The describe+triage stage's default `maxItems=60` overflow is
  `process-partial-with-pending` (configurable `pending-only`): over the cap it
  processes the deterministic candidate prefix and lists every remaining
  candidate as `pending-over-cap` in the report/PR body instead of a
  zero-call `over-item-cap` skip. The refresh workflow exposes dispatch input
  `agent_max_items` over repository variable
  `CLOUD_SDK_UPSTREAM_AGENT_MAX_ITEMS` with safe positive-integer validation
  and fallback to the lane default. Final outcomes
  (`accepted`/`rejected`/`deferred`/`needs_human`/`applied` with candidate id,
  input hash, actor, scope, reason/evidence) are appended to the canonical
  long-term store `meta/upstream/decisions.jsonl` through the shared
  `common/upstream/decision-store.js` reader/writer/schema (US-06);
  `upstream/cloudSdkDecisionStore.js` is only the narrow adapter mapping the
  describe+triage report outcomes/candidate records to normalized decisions and
  staging the merged store for installation, while `agent-candidates.json`,
  `agent-report.json`, `agent-decisions.jsonl` and
  `describe-triage.proposals.json` remain short-term run artifacts;
  `--agent-decisions` replay works from the artifact at zero gateway calls and
  never overwrites the recording. The refresh,
  translation and generator test suites now run against a frozen minimal
  synthetic SDK fixture under `upstream/fixtures/minimal-sdk/` instead of the
  495-page committed skeleton; the publication-contract parity/fragment suites
  still validate the real committed tree.

## Measured surface (pin zilliz-sdk-v0.1.2)

| plane | clients (hub pages) | unique HTTP ops |
| --- | --- | --- |
| Global control | 16 root clients (acl … storage_integrations) | 143 |
| Region control | 4 root clients (environments / notebooks / observability / pipelines) | 107 |
| Data | 5 root clients (milvus + 10 nested sub-clients, models + 3, ray, spark + jobs, **volumes**) | 28 via `_call`; the `milvus_rest` sub-clients dispatch through an operation-spec table, so their methods carry no `http` triple and anchor by name at the fragment level (known boundary, design/15 §4) |

The 12-04 probe recorded Global 141 / Region 73 ops at 0.1.0; the 0.1.2 face
measured above differs in both directions, which is why **the page set is
always derived from the pinned skeleton, never from the design** (the
terraform §4.3.1 lesson). Every client — root or nested — publishes its
own hub page and every method its own page; the sidebar carries the
plane → client → method hierarchy.

## Pin

`meta/upstream/cloud-sdk-upstream-lock.json` pins the release tag (CD1: the
annotated `zilliz-sdk-v<X.Y.Z>` tags are applied automatically on PyPI
publish, so the release→commit mapping is exact):

| field | value |
| --- | --- |
| release | `zilliz-sdk-v0.1.2` (published 2026-12-14) |
| tag commit | `ec51f7a26ceae75f44f65418b8be769369e8e182` |
| extraction | clean venv, `requests==2.32.5` only (extras stay lazy upstream) |

## Source of truth and parity

- `meta/landing.json`, `meta/services/<mount-path>.json` (client hubs) and
  `meta/services/<mount-path>/<method>.json` (method pages) are the reviewed
  source of truth for published pages. Mechanical fields (params, HTTP triples,
  pagination, iter pairing, returns) are bootstrap copies of the pinned
  skeleton and are gated by `cloudSdkParity.js`; the page `title`, the
  sidebar `order`, the `summary` prose, per-parameter `description`s and the
  method `example` are the curated layer (the refresh lane mirrors them onto
  surviving pages, so a pin bump never resets them). Shared markdown under
  `meta/fragments/` — currently `transport-parameters.md` — is included on
  every method page and bound into the derivation manifest.
- `meta/upstream/cloud-sdk-upstream-skeleton.json` is the extractor output
  (reflection for signatures/docstrings/defaults/pagination, AST for the
  `_call(plane, METHOD, PATH)` / `_call_region_raw(METHOD, PATH)` constants).
  Generated control methods without an HTTP triple fail the extraction closed
  — an upstream `_call` refactor cannot pass silently.
- **rest anchors are computed, never hardcoded** (design/15 §4): an SDK
  operation whose `(method, path)` exists in the REST fragment universe
  (`packages/docs-tooling/src/reference/rest/meta/openapi/`) MUST carry a
  `restAnchor`; an anchor for a pair outside the universe fails; SDK
  operations with no REST counterpart (the whole Region face) record `null`
  and are fine. REST growth does not create SDK obligations.
- Summaries are seeded from the first docstring line (falling back to the
  method name), titles from the mount leaf or the method name, and `order` is
  numbered plane by plane and client by client — a client's hub followed by
  its method pages in alphabetical order (the refresh appends a new page
  after the last surviving one); the landing body is curated in the
  generator.

Bootstrap (re-running overwrites curated titles, orders, summaries,
per-parameter descriptions and method examples; the refresh lane mirrors the
narrative layer back after calling it, a hand re-run does not — diff the
curated layer the way the terraform description reconciliation does):

```bash
/tmp/zcsdk-venv/bin/python packages/docs-tooling/src/reference/cloud-sdk/python/extract_sdk_skeleton.py \
  --source /path/to/zilliz-cloud-at-tag/vdc/zilliz-cloud-sdk \
  --tag zilliz-sdk-v0.1.2 --commit ec51f7a26ceae75f44f65418b8be769369e8e182 \
  --out /tmp/skeleton.json \
  --expect-mounts acl,alerts,backups,billing,billing.invoices,billing.usage,clouds,clusters,clusters.on_demand,customer_managed_encryption_key_operations,environments,global_clusters,imports,jobs,metrics,milvus,milvus.aliases,milvus.collections,milvus.databases,milvus.external_collections,milvus.indexes,milvus.partitions,milvus.roles,milvus.snapshots,milvus.users,milvus.vectors,models,models.credentials,models.endpoints,models.gateway,models.integrations,notebooks,observability,pipelines,private_links,projects,ray,regions,service_accounts,spark,spark.jobs,storage_integrations,volumes
node packages/docs-tooling/src/reference/cloud-sdk/scripts/bootstrap-from-skeleton.mjs \
  --skeleton /tmp/skeleton.json \
  --rest-meta packages/docs-tooling/src/reference/rest/meta/openapi \
  --verified-at 2026-12-16T00:00:00.000Z
```

## Release channel gate

Same mechanism as terraform: every fragment carries `nextChannel: "include"`
(whole-manual NEXT staging), the generator emits `channel: next` front matter
plus sidebar `customProps`, and
`manuals/derive/referencePresentation.ts` reads the landing gate
(`readCloudSdkLandingGate`) into the docs-ui `landingChannel` flag so the
nav entry hides on CURRENT deployments. Promotion deletes the fragment
fields — and drops `nextChannel` from the `required` list of
`contracts/cloud-sdk-page-fragment.schema.json` in the same change (the gate
resolver accepts a gate-less page, but the schema lists the field as
required) — and reruns `scripts/generate-reference-presentation.js`.

## Navigation

The manual registers `navOrder: {en: 1, 'zh-CN': 1}` (user ruling 2026-12-14:
zilliz-sdk first in the "API & SDK" dropdown). The dropdown entry is
registry-derived — no hand-written nav entries. The navOrder shift moved
python→2 … rest→8 (CLI/Terraform keep their ops-bucket numbers); the shared
navOrder-6 tie orders CLI before C++ by registry order.

## Page format

One page per client hub (root or nested — the pymilvus class-page analog) and one page per method (the pymilvus method-page analog): a client's hub renders the fully qualified class fence and a link index of its methods and sub-clients, and a method page carries the pymilvus anatomy — `## Request syntax` with one parameter per signature line, `**PARAMETERS:**` bullets (`- **name** (*type*) -`, `**[REQUIRED]**`, curated per-parameter description), the shared transport-parameters fragment, pagination/iteration lines, `**RETURN TYPE:**` and a curated `## Example`. Front
matter is the CLI shape (`beta: true` — the package is 0.1.x Alpha;
`sidebar_class_name: verbatim-label`). Method-page body: the summary line and
the docstring body (upstream prose, parity-checked; the rendered English body
may be replaced by a reviewed `meta/i18n/en.json` overlay entry without
altering the mechanical fragment field), the request-syntax
signature fence, the pymilvus parameter bullets, the shared
`meta/fragments/transport-parameters.md` section included on every method
page, the REST cross-reference when anchored
(links to the RESTful reference landing — deep REST slugs stay inside
`refGen.js`, not duplicated here), pagination/iteration notes, and the method
example. The landing page documents extras installation for `client.milvus`,
`client.spark` and `client.ray`. The
sidebar nests plane → client → method with `()` labels on method entries.

## Localization

- **English curation overlay (PR-1, offline contract only):** reviewed English
  prose revisions live in the optional `meta/i18n/en.json` overlay, validated
  fail-closed by `contracts/cloud-sdk-english-overlay.schema.json`. It covers
  `summaries` keyed by page slug, `docstrings` keyed by stable page identity
  (`<mount>#<name>` for method pages, `<mount>` for client hubs) and
  `paramDescriptions` keyed by method identity then visible parameter name —
  never a flat prose key, examples, titles, sidebar labels or static labels.
  Every entry carries `text`, a source hash (`sourceHash` or
  `sourceDocstringSha256`) and `provenance: "reviewed"`; unknown fields, the
  retired `methodSummaries` section, unknown identities, plumbing parameters,
  stale source hashes and MDX hazards fail closed. The overlay never changes
  fragment fields: the mechanical `docstring` body stays parity-checked against
  the pinned skeleton, and parity validates the overlay in its own layer.
  `cloudSdkFragments.loadEnglishOverlay`/`resolvePageProse` render reviewed
  entries for `en` and fall back to the fragment/upstream values when an entry
  (or the whole file) is absent, so the default tree stays byte-identical.
  Shared transport prose remains single-sourced in
  `meta/fragments/transport-parameters.md` (not duplicated into JSON). PR-7
  adds the offline P3b translation contract from merged reviewed English
  (see the PR-7 bullet above); it only reads reviewed `en.json`, so PR-2's
  non-reviewed proposal channel is never a translation source until explicit
  human promotion writes reviewed `en.json`. PR-2 adds the offline polish
  agent that writes only the separate non-reviewed `meta/i18n/en.proposals.json`
  channel (`provenance: agent_proposed`) plus explicit human promotion into
  reviewed `en.json`; the proposal channel is ignored by
  rendering/parity/manifest generation. `meta/i18n/en.json` and
  `meta/i18n/en.provenance.json` are derivation inputs when present, so any
  overlay edit moves the manifest hash.
- zh-CN (P3): `meta/i18n/zh-CN.json` overlay (`summaries` keyed by slug,
  covering every page including method pages; the retired
  `methodSummaries` section from old overlays is ignored, D8), registry
  `localizedSites: ['zh-CN']` + `chineseTranslation` source, `sidebar-overrides/zh-CN/cloud-sdk.json`,
  and the spec-generated exclusion lists include the fourth lane (`cloud-sdk`).
  Generation fails closed (`CLOUD_SDK_TRANSLATION_MISSING` /
  `CLOUD_SDK_TRANSLATION_INCOMPLETE`) on a missing or partial overlay. P3b
  docstring/parameter/transport translation is available behind the opt-in
  `translationScope: 'full'` contract (default remains summary-only).
- `cloudSdkUpstreamRefresh`'s staging smoke gate generates both `en` and
  `zh-CN`; missing or changed zh summary keys are completed in the same
  refresh/PR by the shared translation stage into the staged
  `meta/i18n/zh-CN.json` overlay (preserving reviewed entries and recording
  source hashes in `meta/i18n/zh-CN.provenance.json`). `report` mode lists the
  exact pending keys in `translation-pending.json` and writes nothing;
  `stage`/`publish` fail closed while any zh summary remains pending; `apply` still opens a Draft PR.
- ja-JP is supported by the offline P3b overlay/generator contract
  (`meta/i18n/ja-JP.json` + `ja-JP.provenance.json`) and the refresh staging
  smoke generates `en`+`zh-CN`+`ja-JP` when full scope is enabled; the manual
  registry still publishes zh-CN only (`localizedSites: ['zh-CN']`) until the
  separate publication activation step adds ja-JP targets.

## Commands

```bash
# Generate English pages, sidebar and derivation manifest into a temp root
node -e "require('./packages/docs-tooling/src/reference/cloud-sdk/cloudSdkGen').generateReference({outputRoot:'/tmp/csdk',toolingSha:'0'.repeat(40),generatedAt:'2026-12-16T00:00:00.000Z'})"

# Parity: fragments vs committed skeleton + computed rest anchors
node -e "console.log(require('./packages/docs-tooling/src/reference/cloud-sdk/cloudSdkParity').verify())"

# Publication contract suite
pnpm test:cloud-sdk-publication-contract

# Upstream lane suite (fully stubbed: fetch/git/python injected) + shared lane contract
pnpm test:cloud-sdk-upstream

# Live read-only loop (needs a contents:read token on the private monorepo)
node scripts/cloud-sdk-upstream/drift-watchdog.js --out tmp/cloud-sdk-upstream-watchdog
node packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkSkeleton.js \
  --lock packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json \
  --out tmp/cloud-sdk-upstream-watchdog [--python-bin /path/to/venv/bin/python3]

# Refresh: report the newest stable release without writing (exit 1 when one is available)
node scripts/cloud-sdk-upstream/refresh.js --out tmp/cloud-sdk-upstream-refresh
# Refresh: move lock + skeleton + fragments + inventory to the newest stable release
node scripts/cloud-sdk-upstream/refresh.js --apply --out tmp/cloud-sdk-upstream-refresh
# Refresh: replay an exact dispatch input (an exact stable x.y.z; pre-releases fail closed)
node scripts/cloud-sdk-upstream/refresh.js --release 0.1.4 --apply
```

The fetch/publish pipeline calls the same generator through
`docs-tooling publish-group --site en --group cloud-sdk`; the sync candidate
regenerates `content/en/reference/cloud-sdk`, the en sidebar and the en
derivation manifest from the committed fragments.

## Out of scope

- UAT ladder (design/15 §2 non-goal): page correctness rides the computed
  rest anchors and parity, not wire probes.
- extras-gated capability docs (`client.milvus` / spark / ray): the pages
  only describe the handoff and link pymilvus / Apache Spark / Ray (CD3).
- The upstream `docs/api-reference.md` narrative seed is P3 material; the
  narrative seed pin mode follows the release tag (design/15 §11.4).
