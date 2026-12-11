# Terraform reference (P0)

Generated reference for the Zilliz Cloud Terraform provider, produced from
in-repo fragments under `meta/` by a deterministic generator (`terraformGen.js`).
This is the Terraform lane of design 13: the same architecture as the REST and
CLI references (fragments + generator + pin + parity/drift gates), with the
provider schema as the capability truth.

## Status (2026-12-10)

- **P0 landed:** pinned release, 47 page fragments, generator, manual registry
  wiring, schema-parity gate, publication contract tests, sync-candidate and
  restore-list wiring. The 47 generated pages, the sidebar and the revision
  inventory seed are dev-owned publication state (rust/cpp onboarding
  precedent): they are NOT committed on master — the first
  `fetch-docs.yml --group terraform` dispatch after the master→dev tooling sync
  publishes them, and the sync candidate regenerates them from the committed
  fragments from then on. Reviewers reproduce the full page set locally with
  the generation command below.
- **Not started:** the P1 release watchdog and schema-extraction refresh lane,
  P2 production switch, P3 narrative completion, UAT3 L0/L1/L2.
- **English only at P0.** The zh-CN generation path is implemented and tested
  (i18n overlay + derivation manifest), but no zh source or publication is
  registered yet. There are 403 unique schema descriptions (~27k characters,
  many with code blocks); translating them is the P3 content pass. Enabling zh
  is a data change, not a code change (see "Localization" below).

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
description: "<summary first paragraph> | Cloud"
sidebar_position: 7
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
- To enable zh: add the overlay, register a `chineseTranslation` source and a
  `zh-CN` publication in `manuals/registry.ts`, set
  `presentation.localizedSites: ['zh-CN']`, and add
  `'zh-CN': 'content/zh-CN/reference/terraform'` to `LOCALE_ROOTS`.
  ja-JP remains deferred (D8).

## Commands

```bash
# Generate English pages, sidebar and derivation manifest into a temp root
node -e "require('./packages/docs-tooling/src/reference/terraform/terraformGen').generateReference({outputRoot:'/tmp/tf',toolingSha:'0'.repeat(40),generatedAt:'2026-12-10T00:00:00.000Z'})"

# Gate the fragments against the pinned skeleton (optionally re-derive it)
node scripts/verify-terraform-schema-parity.mjs [--schema <providers schema -json>]

# P0 contract suite
pnpm test:terraform-publication-contract
```

The fetch/publish pipeline calls the same generator through
`docs-tooling publish-group --site en --group terraform`; the sync candidate
regenerates `content/en/reference/terraform`, the en sidebar and the en
derivation manifest from the committed fragments. Derivation manifests are
candidate-derived and do not exist on master.

## Out of scope

- The 20 upstream `docs/guides/` tutorials are not migrated; the existing
  Feishu tutorial page stays untouched and the landing links back to it.
- No ja-JP lane (D8); no zh-CN until the P3 content pass.
- UAT3 L0/L1/L2 validation belongs to P3; BYOC resources are marked
  "not verifiable against UAT3" there.
