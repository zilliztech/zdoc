# Terraform reference

Generated reference for the Zilliz Cloud Terraform provider, produced from
in-repo fragments under `meta/` by a deterministic generator (`terraformGen.js`).
This is the Terraform lane of design 13: the same architecture as the REST and
CLI references (fragments + generator + pin + parity/drift gates), with the
provider schema as the capability truth.

## Status (2026-12-11)

- **P0 landed:** pinned release, 47 page fragments, generator, manual registry
  wiring, schema-parity gate, publication contract tests, sync-candidate and
  restore-list wiring. The 47 generated pages, the sidebar and the revision
  inventory seed are dev-owned publication state (rust/cpp onboarding
  precedent): they are NOT committed on master — the first
  `fetch-docs.yml --group terraform` dispatch after the master→dev tooling sync
  publishes them, and the sync candidate regenerates them from the committed
  fragments from then on. Reviewers reproduce the full page set locally with
  the generation command below.
- **P1 landed (2026-12-11):** the read-only upstream loop —
  `.github/workflows/terraform-upstream-drift-watchdog.yml` runs daily
  (`31 5 * * *`, disjoint from REST `17 4` and CLI `43 4`). The scan compares
  the latest **stable** release against the pin (D10: release candidates are
  report info only); an `always()` reproducibility gate then re-extracts the
  pinned schema offline — checksum-anchored download of the SHA256SUMS asset
  and the platform zip, `terraform providers schema -json` through a
  dev_overrides config (D9: the CLI is lane toolchain, never build chain) —
  and requires the committed skeleton to match byte-for-byte. Drift exits 0
  and rides the report artifact + step summary (design 14 §3.3). The lane is
  deliberately **not** registered in `common/upstream/lanes.js` yet: design 14
  §5 onboards a lane with both workflows, so registration plus the refresh
  workflow, dispatch judgment and kill switch land at P2. First real-run
  evidence (2026-12-11): scan `no-drift` (pin = latest stable,
  `v0.6.47-rc1` correctly info-only) and the full extraction verified the
  committed skeleton against the pinned `darwin_arm64` release.
- **P2 landed (2026-12-14):** the lane joins the shared upstream loop
  (design 14). `terraform` is registered in `common/upstream/lanes.js` and both
  workflows are asserted by the shared `lane-contract.test.js`; the P1-local
  shape test retired. The watchdog gained a dispatch step (validated plan,
  single-flight, 24-hour failure backoff, TOCTOU re-read of the master lock,
  `TERRAFORM_UPSTREAM_AUTO_REFRESH_DISABLED` kill switch) and
  `.github/workflows/terraform-upstream-refresh.yml` turns a dispatched drift
  signal into one draft PR that moves the lock and the skeleton baseline
  together (`scripts/terraform-upstream/refresh.js --apply`), gated by the same
  checksum-anchored offline extraction chain. The watchdog dispatch step rides
  the REST PAT (the job only holds `contents: read`); the refresh PR itself is
  delivered with the repo-scoped GITHUB_TOKEN, so the PR author is
  `github-actions[bot]`, and the refresh workflow dispatches the validation
  workflows explicitly (a bot PR never triggers pull_request runs). The kill
  switch is a repo variable, default off. Review polish absorbed from the P1
  review: tag listing truncation is surfaced as report data, the projection
  module is imported once, and the extraction entry point is shared between
  the verify gate and the refresh.
- **P3 zh-CN landed (2026-12-14):** `meta/i18n/zh-CN.json` carries all 47 page
  summaries and all 403 unique schema description translations (keys are the
  verbatim English strings; inline code spans and fences are preserved
  byte-for-byte). The lane generates both locales: `LOCALE_ROOTS` gained the
  zh-CN content root, `LOCALES` generates both, the manual registry adds the
  `chineseTranslation` source, the zh-CN publication and
  `localizedSites: ['zh-CN']`, and the committed fragment inventory records
  both roots. Generation stays fail-closed (a fragment refresh that adds a
  description breaks zh generation until the overlay gains the translation),
  and the overlay hash rides the derivation manifest so a translation edit
  registers as derivation drift. The spec-generated exclusions (translation
  selection, bootstrap resolution, translation-manifest pairing, zh validation
  coverage) now name all three generated references: REST, CLI, Terraform. The
  zh publication lane is wired like the CLI lane's: the `source/terraform-zh-CN`
  fetch unit, the `publish_terraform_zh-CN` fetch job, the zh derivation
  manifest in the `zh-CN:terraform` group ownership, and the zh paths in the
  sync-candidate/sync-contract lists. (At P3, ja stayed deferred (D8);
  PR-11 wired the ja publication surfaces with the lane-config gate — see
  the Localization section below.) As with P0,
  the 47 zh pages, the zh sidebar and the zh derivation manifest are dev-owned
  publication state — the next `fetch-docs.yml --group terraform` dispatch
  publishes them.
- **UAT3 L0/L1/L2 executed (2026-12-14):** the ladder ran against the UAT3
  control plane (data-source smoke, plan-time validation probes, minimal
  apply + destroy with describe-ruled teardown). It surfaced two
  description↔validator gaps and the `host_address` `/v2` base-URL
  requirement, filed upstream as
  [zilliztech/terraform-provider-zillizcloud#250](https://github.com/zilliztech/terraform-provider-zillizcloud/issues/250).
  The ladder is the working recipe behind the refresh PR's UAT3 validation
  checklist; see `runbook/terraform-reference-pipeline.md`. BYOC resources
  stay "not verifiable against UAT3".

- **PR-11 ja-JP publication surfaces landed (2026-12-22):** the translation
  adapter (already locale-parameterized since PR-9) now has every production
  publication surface behind an explicit lane-config gate
  (`translation.locales` contains `ja-JP`): generator locale set, static
  ja section/type/marker labels, the Docusaurus i18n locale root
  (`EXTRA_LOCALE_ROOTS`), the ja derivation manifest locale, the English-site
  publication wiring (`publish-group --site en` also generates ja), the
  publication-owned/fetch-group/sync-candidate/sync-contract target sets, the
  fetch `en:terraform` group ownership, and the same-refresh ja translation
  slice with its own overlay/provenance/pending artifact. The committed
  default stays zh-CN-only: every ja path is dormant and byte-identical until
  a reviewed activation lands the complete ja overlay with the lane flip.
  ja reuses the H13 identity keys, sourceHash provenance, stale-key cleanup
  and fail-closed report/stage/apply/publish gates — zh-CN behavior is
  unchanged.

## Pin

`meta/upstream/terraform-upstream-lock.json` pins the **latest stable** provider
release, per D10 (stable only; release candidates stay in watchdog reports):

| field | value |
| --- | --- |
| release | `v0.6.47` (published 2026-12-07) |
| tag commit | `9f67b4c80443b497c0604e6cdef4590930895bc2` |
| artifact anchor | `terraform-provider-zillizcloud_0.6.47_SHA256SUMS`, sha256 `ac90bdf6…` |
| schema source | `terraform providers schema -json` from the `darwin_arm64` asset (sha256 `952e3631…`, verified against the release digest) |

The design draft recorded `v0.6.46` because that was stable on 2026-12-01.
Implementation pins the current stable instead; `v0.6.46` actually exposed
21 resources / 18 data sources, so the draft's "22 + 19 = 42 pages" was stale in
both directions. **The page set is derived from the pinned schema, never
hardcoded from the design**: `v0.6.47` has 23 resources + 23 data sources + 1
provider page = **47 pages** (607 attributes including nested blocks).

## Release channel gate (2026-12-11)

Every page fragment carries a top-level `nextChannel` field — the per-page
release-channel gate, mirroring the REST `x-next-channel` vocabulary
(`resolveNextChannel` in `refGen.js`, consumed by the shared docs-ui
`releaseChannel.ts` machinery):

- `"include"` — the page ships on the **NEXT** release channel only. The
  generator emits front matter `channel: next` plus
  `sidebar_custom_props.channel`, marks the sidebar items with
  `customProps.channel: next`, and the build lists the page's route in
  `release-channel-routes.txt`, which the container entrypoint turns into
  nginx 404 rules on CURRENT deployments. The docs-ui sidebar filters, the
  DocItem 404 swap, `noindex`, and the llms.txt/sitemap exclusions are the
  existing generic release-channel layers — nothing in them is
  terraform-specific.
- absent — the page is on the CURRENT channel (published).

The value domain is fail-closed twice: the fragment schema accepts only
`include`, and `resolveNextChannel` (`terraformFragments.js`, shared with
`terraformGen.js`) rejects anything else (`TERRAFORM_NEXT_CHANNEL_INVALID`).
`retire-in-next` is not modeled on this axis yet; extend the vocabulary and
schema together if a retirement is ever staged.

**Navigation entries follow the landing gate.**
`manuals/derive/referencePresentation.ts` reads the landing fragment's gate
(`readTerraformLandingGate`) and emits `landingChannel: 'next'` on the
terraform entry of `packages/docs-ui/src/shared/navigation/referenceTargets.generated.ts`
(run `node scripts/generate-reference-presentation.js` after changing gates).
The secondary navbar, the manual-reference sidebar and the mobile menu hide
entries whose landing is NEXT-gated while the deployment serves CURRENT, so a
fully gated manual leaves no dead navigation links behind. This flag lives
only in the docs-ui generated module — the site-config dropdown and
`config/reference-navigation.json` stay channel-free by design (the site
profile schema is strict).

**Initial state:** all 47 pages are gated (whole-manual NEXT staging, 2026-12-11
ruling). **Promotion** is a reviewed master PR that deletes the `nextChannel`
fields (all of them, or per page — the gate is per-page by design), reruns
`generate-reference-presentation.js` so `landingChannel` clears, and lets the
master→dev sync / Fetch regenerate the pages without `channel:`; the route
then leaves the NEXT listing on the next build. **P2 refresh note:** a pin-bump refresh preserves `nextChannel` on surviving
pages and stamps `include` on newly seeded pages when the landing is still
NEXT-gated. Promotion remains a reviewed master PR that deletes the fragment
field.

## Source of truth and parity

- `meta/provider.json`, `meta/resources/*.json`, `meta/data-sources/*.json` are
  the reviewed source of truth for published pages.
- `meta/upstream/terraform-upstream-skeleton.json` is the description-free
  projection of the pinned schema: names, types, nesting, required / optional /
  computed / sensitive / deprecated. Prose never enters the skeleton.
- `scripts/verify-terraform-schema-parity.mjs` compares fragments to the
  skeleton and fails on any missing/extra resource, data source, attribute, or
  type/flag change. With `--schema <providers schema -json>` it first re-derives
  the skeleton from that document, so a stale baseline cannot pass.
- Example HCL, import snippets and summaries are narrative inputs; they are
  hashed by the derivation manifest but not compared by parity.

Bootstrap (P0 only; P1 replaces the local checkout with the pinned release
download in the refresh lane):

```bash
node packages/docs-tooling/src/reference/terraform/scripts/bootstrap-from-schema.mjs \
  --schema /path/to/schema.json \
  --provider-repo /path/to/terraform-provider-zillizcloud@v0.6.47 \
  --release 0.6.47
```

## Page format

One page per resource, data source, and the provider. `slug` and `file` are
locale-invariant (no `titles.json`).

| kind | file | slug | Docusaurus doc id |
| --- | --- | --- | --- |
| provider | `index.md` | `/terraform` | `terraform/index` |
| resource | `resources/<name>.md` | `/terraform/resources/<name>` | `terraform/resources/<name>` |
| data source | `data-sources/<name>.md` | `/terraform/data-sources/<name>` | `terraform/data-sources/<name>` |

Front matter is the CLI shape with the Terraform sidebar:

```yaml
title: "zillizcloud_cluster (Resource) | Cloud"   # zh: zillizcloud_cluster（资源）
slug: /terraform/resources/zillizcloud_cluster
sidebar_label: "zillizcloud_cluster"
sidebar_class_name: verbatim-label
beta: false
added_since: false          # no per-release history at P0; P3 may derive it
last_modified: false
deprecate_since: false
channel: next               # release-channel gate; absent once promoted
description: "<summary first paragraph> | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: terraformSidebar
```

`sidebar_class_name: verbatim-label` opts every Terraform sidebar item out of
the site-wide `text-transform: capitalize` rules: sidebar labels here are
provider identifiers (`zillizcloud`, `zillizcloud_cluster`) and must render
verbatim, not as `Zillizcloud(_cluster)` (2026-12-11 format ruling).

Body sections, in order:

1. `# <title>` and the summary paragraph.
2. `## Example Usage\{#example-usage}` — the upstream example, verbatim in a
   `terraform` fence. Omitted when upstream has no example (currently only
   `zillizcloud_byoc_vpc_endpoint_service`).
3. `## Schema\{#schema}` — **one merged, alphabetically sorted tree per
   level**. The row carries only `` - `name` (Type) `` plus the inline
   requirement markers from the 2026-12-10 ruling: `**Required**` when the
   schema flags the attribute required, `**Read-only**` when it is
   computed-only; Optional is the unmarked default and **no other markers are
   emitted** (no Sensitive, no Deprecated, no Optional tag). The description is
   the attribute's child node, kept on its own rendered line by a trailing
   backslash hard break on the row — a plain newline collapses back into the
   row as a soft-break space (2026-12-11 ruling). Every description line stays
   indented inside the item, and nested object/block attributes indent one
   level under their parent — no Required/Optional/Read-Only subsections, no
   "Nested Schema" sections, no cross-links.
   Callout blockquotes in upstream prose render as Docusaurus admonitions:
   `> **Note:** …` becomes an indented `:::note` block and `> **Sensitive:** …`
   becomes `:::caution[Sensitive]`; any other blockquote shape passes through
   unchanged. zh-CN prose must keep the same `> **X:**` shapes for the
   conversion to apply.
4. `## Import\{#import}` for resources whose upstream docs publish an import
   snippet (currently `cluster_restore`, `service_account`,
   `service_account_api_key`). The snippet is copied verbatim.

Type formatting follows `tfplugindocs` minus the markers: primitives as
`String` / `Number` / `Boolean`; collections as `List of String`,
`Set of String`, `Map of Set of String`; object/block attributes as
`Attributes`, `Attributes List`, `Block`.

Sidebar (`generated/en/sidebars/terraform.sidebar.js`) is the provider landing
doc plus `Resources` and `Data Sources` categories, alphabetically ordered by
`order`; category labels are localized (`资源` / `数据源`). Every sidebar item
carries an explicit `key` (`doc:terraform/<file>`, `category:terraform/<dir>`):
Docusaurus derives sidebar translation keys from the item label, and resource
vs data source names collide for six pages (cluster, project, partitions,
byoc_i_project_settings, service_account, service_account_api_key), so keys are
what keeps the ja-JP locale build from failing with duplicate translation keys.

### MDX safety

Upstream `MarkdownDescription` prose is plain markdown, but the pages are MDX.
The generator sanitizes every embedded prose string (`mdxSafeText`):

- a multi-line "inline" code span (upstream writes these) becomes a fenced
  `text` block — braces inside fences stay literal;
- single-line code spans are preserved verbatim;
- every remaining bare `{` / `}` is backslash-escaped, because a bare brace
  starts a JSX expression and fails the build with an acorn parse error.

The Schema tree renders nothing but the attribute rows themselves — no nested
section headings and no cross-links, so anchor and translation-key collisions
cannot occur inside the schema at all. Multi-line descriptions stay inside
their list item as hard-broken paragraphs and blank-line-separated blocks
(valid MDX); the P3 narrative pass may tighten them.

`meta/summary-overrides.json` supplies summaries for the three upstream data
sources with no prose (`external_id`, `gcp_service_account`, `project`). It is a
bootstrap input, not part of the derivation hash.

## Localization

- English pages are generated from the fragments' own prose.
- zh-CN is generated from `meta/i18n/zh-CN.json`, an overlay keyed by English
  description string (schema descriptions repeat across pages, so a path-keyed
  overlay would duplicate them) plus a per-page summary keyed by slug:
  `{schemaVersion, locale, summaries: {<slug>: text}, descriptions: {<english>: text}}`.
  Generation fails closed (`TERRAFORM_TRANSLATION_INCOMPLETE`) if any summary or
  non-empty description is missing.
- zh-CN is enabled (P3, 2026-12-14): the overlay exists, the registry carries
  the `chineseTranslation` source, the `zh-CN` publication and
  `presentation.localizedSites: ['zh-CN']`, and `LOCALE_ROOTS` maps
  `'zh-CN': 'content/zh-CN/reference/terraform'`. The zh pages and sidebar are
  dev-owned until the next `--group terraform` fetch publishes them.
- Updating translations: edit `meta/i18n/zh-CN.json` (identity-keyed per H13;
  the provenance sidecar binds the English source per key). The overlay hash
  rides the derivation manifest, so a translation-only edit is derivation
  drift by design — regenerate the manifest in the same change. A fragment
  refresh that adds a new description fails zh generation closed until the
  overlay gains the translation (`TERRAFORM_TRANSLATION_INCOMPLETE`); the
  refresh's shared translation stage completes missing or changed zh keys
  into the staged overlay in the same PR, with `report` listing pending keys
  in `translation-pending.json` and `stage`/`apply`/`publish` failing closed
  until complete.
- ja-JP (PR-11, H14): fully wired, **dormant by default**. The translation
  adapter is locale-parameterized, the generator carries ja static
  section/type/marker labels (natural language only — resource names,
  attribute paths, examples/import code and schema identifiers stay
  invariant), `EXTRA_LOCALE_ROOTS` maps ja to the Docusaurus i18n tree
  (`i18n/ja-JP/docusaurus-plugin-content-docs-reference/current/terraform`),
  the derivation manifest accepts a ja locale, the English site publication
  and the sync candidate own the ja pages + `generated/ja-JP/manifests/
  terraform-derivation.json` behind the `terraformJaPublicationEnabled` gate,
  and the refresh translates ja in the same run with its own overlay,
  provenance and `translation-pending.ja-JP.json`. Activation = add
  `ja-JP` to `translation.locales` in `lane.yaml` together with a complete
  reviewed `meta/i18n/ja-JP.json` + `ja-JP.provenance.json`; until then every
  ja target set stays byte-identical, and an enabled-but-incomplete ja state
  fails closed with the exact pending keys (see the runbook's
  *ja-JP enablement* section).

## Commands

```bash
# Generate English pages, sidebar and derivation manifest into a temp root
node -e "require('./packages/docs-tooling/src/reference/terraform/terraformGen').generateReference({outputRoot:'/tmp/tf',toolingSha:'0'.repeat(40),generatedAt:'2026-12-10T00:00:00.000Z'})"

# Gate the fragments against the pinned skeleton (optionally re-derive it)
node scripts/verify-terraform-schema-parity.mjs [--schema <providers schema -json>]

# Read-only upstream loop (design 13 P1/P2): release scan, dispatch plan,
# pinned-schema reproducibility gate. The gate downloads the pinned release
# (~30 MB), needs the terraform CLI (D9), and writes evidence into --out.
node scripts/terraform-upstream/drift-watchdog.js --out tmp/terraform-upstream-watchdog
node packages/docs-tooling/src/reference/terraform/upstream/verifyTerraformSkeleton.js \
  --lock packages/docs-tooling/src/reference/terraform/meta/upstream/terraform-upstream-lock.json \
  --out tmp/terraform-upstream-watchdog

# Refresh (P2): dry-run report, or --apply to reconcile fragments and write
# inventory + skeleton, lock last. The refresh workflow runs this on a
# dispatched drift signal and opens one draft PR.
node scripts/terraform-upstream/refresh.js --out tmp/terraform-upstream-refresh
node scripts/terraform-upstream/refresh.js --apply --out tmp/terraform-upstream-refresh

# Publication contract suite
pnpm test:terraform-publication-contract

# Upstream lane suite
pnpm test:terraform-upstream
```

The fetch/publish pipeline calls the same generator through
`docs-tooling publish-group --site en --group terraform`; the sync candidate
regenerates `content/en/reference/terraform`, the en sidebar and the en
derivation manifest from the committed fragments. Derivation manifests are
candidate-derived and do not exist on master.

## Out of scope

- The 20 upstream `docs/guides/` tutorials are not migrated; the existing
  Feishu tutorial page stays untouched and the landing links back to it.
- The ja-JP translation **content** pass (the overlay itself) is not produced
  on master: the publication surfaces are wired and gated (PR-11), and the
  overlay lands through a refresh run's translation stage when the ja
  activation is approved. zh-CN landed with the P3 content pass and is
  completed in the same refresh PR by the shared translation stage.
- UAT3 L0/L1/L2 validation is an operator task during refresh review (see
  `runbook/terraform-reference-pipeline.md`), never part of the build chain;
  BYOC resources are "not verifiable against UAT3".
