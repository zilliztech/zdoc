# Cloud SDK reference (P0)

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
  peeled `ec51f7a26c…`), the committed skeleton, 25 service fragments + the
  landing fragment (451 methods, 144 computed rest anchors), the generator,
  the parity suite, and the manual registry wiring (`navOrder: 1` — first
  entry of the "API & SDK" dropdown — `localizedSites: []` en-only, whole
  manual staged on the NEXT release channel like terraform P0). The 26
  generated pages, the sidebar and the revision inventory seed are dev-owned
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
  §3.3). The dispatch step is a **pinned shadow**: the plan is always computed
  with the kill switch forced on and nothing dispatches, because the refresh
  workflow does not exist until P2. The lane is deliberately **not registered**
  in `common/upstream/lanes.js` yet — registration obliges a refresh workflow
  by lane-contract (design 14 §5), so P1 uses a local lane descriptor and its
  own workflow shape test (`cloudSdkWatchdog.workflow.test.js`), which retires
  when P2 registers the lane (the Terraform P1 precedent). First real-run
  evidence (2026-12-17): scan `no-drift` (pin 0.1.2 = newest stable) and the
  full gate verified the committed skeleton against the pinned
  `ec51f7a` checkout.
- **Not yet built (design/15 P2–P3):** the refresh lane and the
  `common/upstream/lanes.js` registration + live dispatch (P2), and the zh-CN
  overlay flip (P3).

## Measured surface (pin zilliz-sdk-v0.1.2)

| plane | services (pages) | unique HTTP ops |
| --- | --- | --- |
| Global control | 16 root clients (acl … volumes) | 143 |
| Region control | 4 root clients (environments / notebooks / observability / pipelines; `models.gateway` rides the data-plane `models` page) | 107 |
| Data | 5 root clients (milvus + 10 nested sub-clients, models + 3, ray, spark + jobs, volumes) | 28 via `_call`; the `milvus_rest` sub-clients dispatch through an operation-spec table, so their methods carry no `http` triple and anchor by name at the fragment level (known boundary, design/15 §4) |

The 12-04 probe recorded Global 141 / Region 73 ops at 0.1.0; the 0.1.2 face
measured above differs in both directions, which is why **the page set is
always derived from the pinned skeleton, never from the design** (the
terraform §4.3.1 lesson). Nested sub-clients render as sections of their
parent page; pure hubs (`billing`) publish as hub pages.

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

- `meta/landing.json` and `meta/services/<mount>.json` are the reviewed source
  of truth for published pages. Mechanical fields (params, HTTP triples,
  pagination, iter pairing, returns) are bootstrap copies of the pinned
  skeleton and are gated by `cloudSdkParity.js`; `summary` prose is the
  curated layer.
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
  method name); the landing body is curated in the generator.

Bootstrap (re-running overwrites curated summaries, so a refresh absorption
diffs the summary layer like the terraform description reconciliation):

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
fields and reruns `scripts/generate-reference-presentation.js`.

## Navigation

The manual registers `navOrder: {en: 1, 'zh-CN': 1}` (user ruling 2026-12-14:
zilliz-sdk first in the "API & SDK" dropdown). The dropdown entry is
registry-derived — no hand-written nav entries. The navOrder shift moved
python→2 … rest→8 (CLI/Terraform keep their ops-bucket numbers); the shared
navOrder-6 tie orders CLI before C++ by registry order.

## Page format

One page per root service client; nested sub-clients are sections. Front
matter is the CLI shape (`beta: true` — the package is 0.1.x Alpha;
`sidebar_class_name: verbatim-label`). Body per method: summary line, REST
cross-reference when anchored (links to the RESTful reference landing —
deep REST slugs stay inside `refGen.js`, not duplicated here), a python
signature fence, a parameter table (transport kwargs documented once per
page), pagination and iteration notes.

## Localization

- English only at P0 (`localizedSites: []` — the terraform-before-P3 shape):
  excluded from translation units, landing reconciliation and zh sidebar
  derivation.
- zh-CN is the P3 flip: `meta/i18n/zh-CN.json` overlay (`summaries` keyed by
  slug, `methodSummaries` keyed by `<mount>#<method>`), registry
  `localizedSites: ['zh-CN']` + `chineseTranslation` source, and the
  spec-generated exclusion lists extend to the fourth lane. Generation fails
  closed (`CLOUD_SDK_TRANSLATION_INCOMPLETE`) on missing translations.
- ja-JP stays deferred (D8): no `localizedSites` entry, so every ja selector
  returns no targets.

## Commands

```bash
# Generate English pages, sidebar and derivation manifest into a temp root
node -e "require('./packages/docs-tooling/src/reference/cloud-sdk/cloudSdkGen').generateReference({outputRoot:'/tmp/csdk',toolingSha:'0'.repeat(40),generatedAt:'2026-12-16T00:00:00.000Z'})"

# Parity: fragments vs committed skeleton + computed rest anchors
node -e "console.log(require('./packages/docs-tooling/src/reference/cloud-sdk/cloudSdkParity').verify())"

# P0 contract suite
pnpm test:cloud-sdk-publication-contract

# P1 upstream suite (fully stubbed: fetch/git/python injected)
pnpm test:cloud-sdk-upstream

# Live read-only loop (needs a contents:read token on the private monorepo)
node scripts/cloud-sdk-upstream/drift-watchdog.js --out tmp/cloud-sdk-upstream-watchdog
node packages/docs-tooling/src/reference/cloud-sdk/upstream/cloudSdkSkeleton.js \
  --lock packages/docs-tooling/src/reference/cloud-sdk/meta/upstream/cloud-sdk-upstream-lock.json \
  --out tmp/cloud-sdk-upstream-watchdog [--python-bin /path/to/venv/bin/python3]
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
