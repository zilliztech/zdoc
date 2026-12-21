---
title: "Changelogs | Cloud"
slug: /changelogs
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "Last updated Dec 21, 2026 | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-changelogs
sidebar_label: "Changelogs"
sidebar_position: 1
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/changelogs/source.md"

---

import Grid from '@site/src/components/Grid';

# Changelogs

Last updated: Dec 21, 2026

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Next releases**

    </div>

    <div>

        - More Lake-Search features are on the way.

    </div>

</Grid>

## 2026\{#2026}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Dec 21, 2026](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**

    </div>

    <div>

        - 🚀 **[Milvus 3.0 is generally available for Dedicated clusters](./release-notes-2612#milvus-30-is-generally-available-for-dedicated-clusters)**: Milvus 3.0 is now the only version you can select when you create an eligible Dedicated cluster. All Milvus 3.0 Public Preview features are now generally available, including collection snapshots.

        - 💾 **[Milvus 3.0 backups include built index files](./release-notes-2612#milvus-30-backups-include-built-index-files)**: Every new backup of a cluster running Milvus 3.0 includes built index files, which can shorten restores and increase backup storage charges.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Dec 7, 2026](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**

    </div>

    <div>

        - 🔑 **[Manage application identities and API keys with Service Accounts](./release-notes-2612#manage-application-identities-and-api-keys-with-service-accounts)**: Give applications and automation their own identities, assign roles to each Service Account, and manage its API keys independently of individual users. Existing customized API keys are linked to a Service Account with their value, expiration date, and access preserved.

        - 🚀 **[Choose the Milvus version when creating a Dedicated cluster](./release-notes-2612#choose-the-milvus-version-when-creating-a-dedicated-cluster)**: Pick Milvus 2.6 (GA) or, where available, Milvus 3.0 (Public Preview) when you create a Dedicated cluster. The GA version is selected by default.

        - 📤 **[Download and forward platform audit logs](./release-notes-2612#download-and-forward-platform-audit-logs)**: Download up to 100,000 matching organization audit records per export (up to 90 days per query), or forward organization-wide events continuously to an Amazon S3, Google Cloud Storage, Azure Blob Storage, or HTTPS Endpoint destination.

        - 📊 **[Monitor Lake-Search activity and usage](./release-notes-2612#monitor-lake-search-activity-and-usage)**: Review cluster activity and request phases, see which requests each compute activation served, and export Query CU or Indexing CU usage for an invoice.

        - 🪆 **[Nested arrays and schema changes for StructArray subfields (Public Preview)](./release-notes-2612#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview)**: Define scalar array subfields, allow null values at the element level, and add or drop nullable subfields on existing StructArray fields in Milvus v3.0.x Dedicated clusters.

        - 🗄️ **[Use a Dedicated collection as an External Collection source (Public Preview)](./release-notes-2612#use-a-dedicated-collection-as-an-external-collection-source-public-preview)**: Query a regular collection in a Dedicated cluster without exporting to object storage. The source cluster and the target Lake-Search database must be in the same project and region.

        - 🔐 **[BYOC encryption, storage, and migration](./release-notes-2612#byoc-encryption-storage-and-migration)**: Assign an existing Azure Blob Storage container per Dedicated BYOC cluster with the Terraform `bucket_info` setting, migrate vector data with Vector Transport Service, and import data from an External Volume.

        - 🛠️ **[Enhancements](./release-notes-2612#enhancements)**:

            - 🌐 Import data into a Global Cluster from the primary cluster.

            - 📂 Upload files to a Managed Volume from the console.

            - ⚙️ Choose Capacity-first, Balanced, or Precision-first index build levels during offline migration.

            - 📈 Compare cluster load and status from the cluster list.

            - ☁️ Request object-storage External Collections on Microsoft Azure.

            - 💰 Lake-Search meters storage and storage requests on Google Cloud and Microsoft Azure.

            - 🕐 Schedule collection snapshots on eligible Dedicated clusters (On Request), with retention up to 30 days.

            - 🔍 Filter by vector availability with `IS NULL` and `IS NOT NULL`.

            - 🧩 Combine vector similarity with signals such as popularity and freshness using Function Chain (Public Preview).

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Nov 30, 2026](./release-notes-2611#lake-search-ga)**

    </div>

    <div>

        - 🚀 Lake-search becomes generally available (GA).

            - 🗄️ **External collections.** Build indexes and search Parquet, Lance, and Iceberg datasets in place. Refresh an external collection to reflect changes in the source data. For details, refer to [Create an External Collection](/docs/create-external-collection).

            - 🌊 **Lake-search clusters.** Explore datasets with vector searches and queries. Clusters start automatically when requests arrive and scale to zero after a configurable idle period. For details, refer to the [Lake-search cluster guide](/docs/create-lake-search-cluster).

            For supported regions, refer to [Cloud Providers & Regions](/docs/cloud-providers-and-regions).

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Oct 29, 2026](./release-notes-2610#milvus-v30x-public-preview)**

    </div>

    <div>

        - 🐦 **[Milvus v3.0.x Public Preview](./release-notes-2610#milvus-v30x-public-preview)** is now available on Dedicated clusters — upgrade from the console with no downtime and no index rebuild:

            - ↕️ **ORDER BY for [queries](./get-and-scalar-query) and [searches](./single-vector-search)** — sort results by one or more scalar fields with `order_by` and `order_by_fields`.

            - 🧮 **[Query aggregation](./get-and-scalar-query)** — group results with `group_by_fields` and compute `count`, `min`, `max`, `sum`, and `avg` per group on the server.

            - 🗂️ **[Search Aggregation](./search-aggregation)** — bucket ANN candidates by scalar fields and return representative hits, with up to four aggregation levels in one request.

            - 🔤 **[Regular expression filtering](./pattern-match)** — filter `VARCHAR` fields, JSON string paths, and array elements with the `=~` and `!~` operators (RE2 syntax).

            - 🎯 **[Membership Match filtering](/docs/membership-match)** — filter entities by set membership sent as a compact binary blob: `roaring` for exact matching on signed integers (also in `delete`), `bloom` for approximate matching.

            - #️⃣ **[MinHash Function](./minhash-function)** — server-side MinHash signatures searched with the `MINHASH_LSH` index for near-duplicate detection and deduplication without an external model.

            - 📜 **[TEXT data type](./use-text-field)** — store long text beyond the 65,535-byte `VARCHAR` limit and feed it to BM25 full-text search.

            - 🧩 **[Flexible schema changes](./add-fields-to-an-existing-collection)** — add or drop fields and Functions on existing collections without recreating them.

            - 🪆 **StructArray enhancements** — [element-level search](./use-array-of-structs) with more vector types, plus [match operators](./struct-array-filtering) such as `MATCH_ANY` and `MATCH_ALL`.

            - ⏳ **[Entity-level TTL](./set-collection-ttl)** — expire individual entities through a `TIMESTAMPTZttl_field`; `NULL` means never expires.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[Oct](./release-notes-2610#zero-downtime-migration)[ 19, 2026](./release-notes-2610#zero-downtime-migration)**

    </div>

    <div>

        - 🚚 [Zero Downtime Migration](/docs/zero-downtime-migration) migrates collections into an existing Dedicated cluster with no downtime, syncing incremental changes for up to 7 days before cutover.

        - 📥 [Data Backfill](/docs/data-backfill) bulk-updates selected fields of existing entities from Parquet files by primary key, with `coalesce`, `overwrite`, and `replace` modes plus a no-change precheck.

        - 🔐 [CMEK with Google Cloud clusters](/docs/gcp-kms): `Business Critical` projects can select a Google Cloud KMS key when creating a Dedicated cluster or restoring an encrypted backup.

        - 🌍 Two [more BYOC regions](/docs/cloud-providers-and-regions): Google Cloud europe-west9 (Paris) and AWS ap-southeast-7 (Thailand).

        - 🔑 SSO enforcement can now [exempt Organization Owners](/docs/enforce-sso-in-your-organization), and [Ping Identity (PingOne)](/docs/single-sign-on-with-ping-one) joins the SSO options via SAML 2.0.

        - ⏱️ [Keep-warm schedules for Lake-Search](/docs/manage-lake-search-clusters) hold weekly running windows, managed in the console or through the `keepWarm` API object.

        - 📦 [Migrating from Milvus](/docs/via-endpoint) can now skip index creation per collection and build the indexes later.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Sept 22, 2026**

    </div>

    <div>

        🐦 **Serverless and Free clusters are now compatible with Milvus v3.0.x** — Zilliz Cloud has upgraded Serverless clusters to Milvus v3.0.x, so you can use the following features with no action on your side:

        - [Search aggregation](/docs/search-aggregation)

        - Order by for [searches](/docs/single-vector-search#sort-search-results-by-scalar-fields) and [queries](/docs/get-and-scalar-query#sort-query-results)

        - [Query aggregation](/docs/get-and-scalar-query#aggregate-query-results)

        - [Regular expression filtering](/docs/pattern-match#use-regex)

        - [Element-level search](/docs/search-with-struct-array#run-element-level-search) and [match operators](/docs/struct-array-filtering) for StructArray fields

        - [MinHash function](/docs/minhash-function)

        - [Entity-level TTL](/docs/set-collection-ttl#set-entity-level-ttl)

        - [Dropping fields and functions](/docs/add-fields-to-an-existing-collection#drop-fields-from-an-existing-collection) from existing collections

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Sept 3, 2026**

    </div>

    <div>

        - 🔐 **Enhanced [access control](/docs/access-control-overview)** — Separate organization and project roles, create custom project roles, assign roles to IdP-synced groups, [provision users and groups with SCIM](/docs/scim-provisioning-overview), and manage roles through APIs.

        - 🐢 **Slow logs for Dedicated clusters** — Capture slow Search, Hybrid Search, and Query requests and deliver the logs to your own object storage for analysis.

        - 📈 **Configure replicas and autoscaling at cluster creation** — Set [replica counts and Query CU](/docs/create-cluster) autoscaling ranges when creating Dedicated or Global Clusters.

        - 🌎 **Region-aware project navigation** — [Manage project](/docs/manage-projects) resources by region, add or remove regions more easily, and streamline cluster creation in multi-region projects.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Aug 6, 2026**

    </div>

    <div>

        - **New Region**: 🇯🇵 Tokyo, Japan (GCP)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **Aug 3, 2026**

    </div>

    <div>

        - **New Region**: 🇬🇧 London, United Kingdom (AWS)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 15, 2026](./release-notes-2607#byoc-supports-storage-integrations-and-external-volumes)**

    </div>

    <div>

        - 💾 [Storage integration](/docs/byoc/integrate-with-aws-s3) and [external volumes](/docs/byoc/external-volume) become available for BYOC projects.

        - 📈 [Collection-level metrics](/docs/metrics-alerts-reference) go online for Lake-Search.

        - 💳 Lake-Search and external volumes now incur charges. For the breakdown, see [Lake-Search Cost](/docs/lake-search-cost) and [Storage Request Cost](/docs/storage-request-cost).

        - 💻 [Programmable storage integrations](/reference/restful/storage-integration-operations-v2) are available through RESTful APIs.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 6, 2026](./release-notes-2607)**

    </div>

    <div>

        - 🔒 Zilliz Cloud **Bring Your Own Cloud Infrastructure (BYOC-I)** now supports **Google Cloud Platform (GCP)**. For details, refer to [Deploy BYOC-I on GCP](/docs/byoc/deploy-byoc-i-gcp) for step-by-step manual guides, and [Terraform Provider](https://registry.terraform.io/providers/zilliztech/zillizcloud/latest/docs) for IaC automation.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 24, 2026](./release-notes-2606)**

    </div>

    <div>

        - 💾 You can now orchestrate highly customized backup cycles. For details, see [Schedule Automatic Backups](/docs/schedule-automatic-backups).

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 17, 2026](./release-notes-2606)**

    </div>

    <div>

        - 💾 You can now specify the compatible Milvus version when you restore a cluster. For details, see [Restore from Backup Files](/docs/restore-from-backup-files) and [Use Recycle Bin](/docs/use-recycle-bin).

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 3, 2026](./release-notes-2606#nullable-vector)**

    </div>

    <div>

        - 📅 Vector fields now support the `nullable` attribute, making it possible to add a new vector field to an existing collection.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 13, 2026](./release-notes-2605#byoc-multi-dataplane-support)**

    </div>

    <div>

        - 🔒 Multiple data planes in different regions are allowed in your BYOC projects.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 7, 2026](./release-notes-2605)**

    </div>

    <div>

        - 🏠 Zilliz Cloud evolves from a vector database product into a Lake-Search platform with the following highlighted features:

            - [Search in Lake-Search](/docs/quick-start-to-lake-search)

            - [External data lake search](/docs/quick-start-to-external-data-lake-search)

        - 🐦 Milvus v3.0.x enters Private Review for Lake-Search in Zilliz Cloud with the following features:

            - [External collections and backfill](./create-external-collection)

            - [Nullable vectors](./nullable-fields)

            - [Embedding list searches and filtering](./use-array-of-structs),

            - [MinHash function](./minhash-function)

            - Order by for [searches](./single-vector-search#single-vector-search) and [queries](./get-and-scalar-query#sort-query-results)

            - [Snapshots](./snapshots)

            - [Entity TTL](./set-collection-ttl)

            - Force merge

            - Custom dictionaries and tokenizers

            - Spark semantic deduplication and abnormal detection

        - 💾 The read-only [external volumes](/docs/external-volume) for import, migration, and external-collection workflows become online.

        - 🔍︎ Collection-level [large top-K](/docs/use-large-topk) becomes available, expanding the maximum number of returned entities from 16,384 to 1,000,000 for enabled collections

        - 🗺️ [Regional constraints are available in projects](/docs/manage-projects), helping enterprises manage data residency and keep regional data-plane access explicit.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **April 27, 2026**

    </div>

    <div>

        - **New Region**: 🇰🇷 Seoul, Korea (AWS)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April](./release-notes-2604)[ 11, 2026](./release-notes-2604)**

    </div>

    <div>

        - [🌎 Global cluster](/docs/global-cluster-explained) now fully supports regional disaster recovery failure with refined platform capabilities.

        - 📈 More fine-grained [metrics are available at the collection level](/docs/metrics-alerts-reference).

        - 📋 [Access logs](/docs/access-log-overview) are available in Public Preview.

        - ⚙️ The [maintenance window](/docs/organization-settings) has been redesigned to provide more predictable upgrade scheduling and proactive notifications.

        - 👥 A new [cluster admin](/docs/manage-platform-roles) role grants team members operational access to specific clusters without full project-level admin privileges.

        - 💾 Tiered storage becomes available to clusters in BYOC projects.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 9](./release-notes-2602#sso-enforcement)[, 2026](./release-notes-2602#sso-enforcement)**

    </div>

    <div>

        - 🔐 [SSO enforcement](/docs/enforce-sso-in-your-organization) to restrict access from non-SSO authentication.

        - 👥 Cluster-level access control configured at the [organization-](/docs/manage-platform-roles)[ and ](/docs/manage-platform-roles)[project-level](/docs/manage-platform-roles) for fine-grained data access.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 4](./release-notes-2602#new-region-aws-ireland)[, 2026](./release-notes-2602#new-region-aws-ireland)**

    </div>

    <div>

        - **New Region**: 🇮🇪 AWS Ireland (eu-west-1)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 29, 2026](./release-notes-2601#another-milvus-v26x-new-feature)**

    </div>

    <div>

        - 🚀   Another new Milvus v2.6.x features become available on Zilliz Cloud

            - [Primary-Key Search](./primary-key-search)

        - 🔒 BYOC-I becomes available on [Microsoft Azure](/docs/byoc/deploy-byoc-i-azure).

        - 🔐 [Customer-managed encryption keys](/docs/cmek) are available for the encryption of data at rest in your Zilliz Cloud clusters.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 15, 2026](./release-notes-2601)**

    </div>

    <div>

        - 🚀   New Milvus v2.6.x features become available on Zilliz Cloud

            - [TIMESTAMPTZ Field](./use-timestamptz-field)

            - [Text Highlighter](./text-highlighter)

        - 🤖 Model-based embedding functions such as [OpenAI](./openai), [Voyage AI](./voyage-ai), and [Cohere](./cohere), and reranking functions, such as [Cohere reranker](./cohere-model-ranker) and [Voyage AI reranker](./voyage-ai-model-ranker), for public preview.

        - 🤖 Hosted models for private preview.

        - 🛠️ [Dynamic replica autoscaling](/docs/auto-scaling) with intelligence.

        - 📅 Advanced [scheduled scaling](/docs/scheduled-scaling) with familiar cron settings.

        - 🌎 [Global cluster](/docs/global-cluster-explained) becomes alive. [Contact us](https://support.zilliz.com/hc/en-us) to access.

        - ☁️ BYOC becomes more user-friendly with the following enhancements:

            - Full autoscaling capabilities, such as [Manual Scaling](/docs/manual-scaling), [Auto-scaling](/docs/auto-scaling), and [Scheduled Scaling](/docs/scheduled-scaling).

            - [Technical support access control](/docs/byoc/deploy-byoc-aws#technical-support-access)

    </div>

</Grid>

## 2025\{#2025}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 26, 2025](./release-notes-2512#milvus-v26-ga)**

    </div>

    <div>

        - 🚀   Milvus v2.6.x becomes generally available (GA)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,75">

    <div>

        **[December 1, 2025](./release-notes-2512#volume-ga-formerly-stage)**

    </div>

    <div>

        - 📦  Stage has been renamed to [Volume](/docs/managed-volume), and becomes GA

        - [🔐  Organization-level IP Whitelist](/docs/setup-console-ip-allowlist) becomes available

        - [🔐  TOTP-based MFA](/docs/multi-factor-auth) becomes available

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 6, 2025](./release-notes-2511#business-critical-plan-availability)**

    </div>

    <div>

        - 🚀  Milvus v2.6.x becomes available on the Zilliz Cloud with more data types:

            - [Geometry](./use-geometry-field), and

            - [Array of Structs](./use-array-of-structs)

        - 🔍  Full-text search capabilities are now available during [migrations](/docs/via-endpoint).

        - ⏰  Customizing the [notification interval](/docs/manage-project-alerts) to suppress repeated alerts.

        - 🔧  The [dynamic field can be enabled for existing collections](./modify-collections#example-5-enable-dynamic-field) without collection recreations.

        - 💳  Subscription plans have been shifted to the project level, while clusters have several deployment options. Read [Detailed Plan Comparison](/docs/select-zilliz-cloud-service-plans) to find more.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,75">

    <div>

        **[October 9, 2025](./release-notes-2510#milvus-v26x-public-preview)**

    </div>

    <div>

        - 🚀  Milvus v2.6.x becomes available on the Zilliz Cloud

            - [Field addition](./add-fields-to-an-existing-collection) without downtime

            - Enhanced full-text search with [multi-language analyzers](./multi-language-analyzers) and [phrase match](./phrase-match)

            - Accelerated JSON filtering with [JSON indexing](./json-indexing) and [Shredding](./json-shredding)

            - [Boost ranker](./boost-ranker) and [Decay rankers](./decay-ranker-oveview) for search result refinement

            - Support for [INT8_VECTOR data type](./use-dense-vector)

        - 💾  Tiered storage upgrade for extended capacity clusters

        - [🔄 Cross-region backup](/docs/backup-to-other-regions) for business continuity strategy

        - [⚙️  Index build levels](/docs/tune-index-build-level) for you to tailor index settings for scenarios

        - 🚧 Pipelines become deprecated

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 20, 2025](./release-notes-2508#autoscaling-upgrade)**

    </div>

    <div>

        - 📈  [Autoscaling upgrade](/docs/auto-scaling) with simplified configuration

        - [📋  Audit logs](/docs/audit-logs) become generally available

        - [🔐  SSO](/docs/single-sign-on) experience improved

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 13, 2025](./release-notes-2508#support-aws-sydney-region)**

    </div>

    <div>

        - **New Region**: 🇦🇺 AWS Sydney (ap-southeast-2)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 15, 2025](./release-notes-2180)**

    </div>

    <div>

        - 🔗  Merge data API for schema evolution.

        - 📦  [Stage](/docs/managed-volume) as a shared staging layer for migration and data import

        - 📅  [Schedule-based cluster autoscaling](/docs/scheduled-scaling)

        - [🔄  Partial restoration](/docs/restore-from-backup-files) of a cluster

        - [⚙️  JSON index](./json-indexing) settings on the Zilliz Cloud console

        - 📊  Quota settings for BYOC projects

        - 🔐  Restoration of RBAC settings during cluster restores

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 9, 2025](./release-notes-2170)**

    </div>

    <div>

        - 📚  [Migration docs and best practices](/docs/migrate-between-clusters) refactored

        - [🚨  Policy-based alerts](/docs/manage-project-alerts) for granular and flexible monitoring

        - ⚙️  mmap settings on the Zilliz Cloud console

        - ☁️  BYOC becomes available on the Google Cloud Platform (GCP)

        - 🤖  Well-designed AI assistant on your commands

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 24, 2025](./release-notes-2150)**

    </div>

    <div>

        - ⚙️  Instance settings and AWS PrivateLink support for BYOC projects

        - 🔍  Fine-granular filtering on a JSON field using [JSON index](./json-indexing)

        - 🛠️  Use the RESTful API to [modify the replica count of your cluster](/reference/restful/modify-cluster-replica-v2).

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 27, 2025](./release-notes-2140)**

    </div>

    <div>

        - 🔒 BYOC-I provides complete data sovereignty

        - [📋  Audit logs for your clusters](/docs/audit-logs) become available

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 27, 2025](./release-notes-2130)**

    </div>

    <div>

        - 🚀  Milvus v2.5.x becomes available on the Zilliz Cloud

        - [🔍  Full Text Search](./full-text-search) complements existing semantic search capability

        - [📋  Audit logs for your clusters](/docs/audit-logs) become available

        - [☁️  BYOC on AWS](/docs/byoc/deploy-byoc-aws) with enhanced security

    </div>

</Grid>

## 2024\{#2024}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 26, 2024](./release-notes-2120)**

    </div>

    <div>

        - 🎯  High recall rate by [turning the search level](/docs/tune-recall-rate)

        - [🔐  Collection-level RBAC support](./cluster-privileges#collection-level-privilege-groups)

        - [💾  mmap](./use-mmap) support for expanded data capacity

        - [🗂️  Database](/docs/database) for multi-tenancy becomes available

        - **New Region**: 🇺🇸 GCP us-central1 (Iowa)

        - [☁️  BYOC](/docs/byoc/deploy-byoc-aws) becomes available on AWS

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 6, 2024](./release-notes-2110)**

    </div>

    <div>

        - 🎨  Zilliz Cloud console refactored

        - 🔄  Data migration with expanded sources:

            - [Qdrant](/docs/migrate-from-qdrant),

            - [Pinecone](/docs/migrate-from-pinecone), and

            - [Tencent Cloud](/docs/migrate-from-tencent-cloud)

        - 💳  Improved payment process and redesigned [invoice page](/docs/view-invoice)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[October 14, 2024](./release-notes-2102)**

    </div>

    <div>

        - [📚  Notebook gallery](https://zilliz.com/learn/milvus-notebooks) is online

        - ⚡  Performance-optimized clusters with expanded capacity

        - 🔄  [Multi-replica](/docs/auto-scaling) becomes generally available

        - **New Region**: 🇯🇵 AWS Tokyo (ap-northeast-1)

        - [📊  Integrate with Prometheus](/docs/prometheus-monitoring)

        - [🔑  Single sign-on (SSO)](/docs/single-sign-on) with Auth0

        - 🎁  Free trail using AWS Marketplace

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 14, 2024](./release-notes-2100)**

    </div>

    <div>

        - ☁️  Serverless clusters become generally available

        - 🔄  [Multi-replica](/docs/auto-scaling) becomes available for public preview

        - 📦  Migration service for you to migrate data to Zilliz Cloud:

            - [Milvus](/docs/migrate-from-milvus)

            - [Elasticsearch](/docs/migrate-from-elasticsearch)

            - [PostgreSQL](/docs/migrate-from-pgvector), and

            - [Across Zilliz Cloud clusters](/docs/offline-migration)

        - 🛠️  RESTful API endpoints for backup, restore, migration, and job management

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[July 23, 2024](./release-notes-291)**

    </div>

    <div>

        - 🛠️  RESTful API endpoints refactored

        - 🤖  Chatbot for easy information retrieval

        - [📋  One-stop job monitoring](/docs/job-center) for backup, restore, migration, and data import

        - [📈  Autoscaling](/docs/manage-cluster) becomes available for private preview

        - 🖼️  Pipelines enhanced with image searches

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 18, 2024](./release-notes-290)**

    </div>

    <div>

        - 🚀  Milvus v2.4.x becomes available on the Zilliz Cloud

            - [Sparse vector](./use-sparse-vector) data type support

            - Float16 & BFloat16 vector data type support

            - [Multi-vector hybrid search](./hybrid-search)

            - [Inverted index](./inverted-index-type) and [fuzzy match](./basic-filtering-operators#pattern-matching-operators)

            - [Grouping search](./grouping-search)

            - Refined MilvusClient interfaces

        - 📊  Pipelines now monitor token usage

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[May 15, 2024](./release-notes-280)**

    </div>

    <div>

        - ☁️  Serverless clusters are in beta now

        - **New Region**: 🇩🇪 Azure Germany West Central (Frankfurt)

        - **New Region**: 🇩🇪 GCP europe-west3 (Frankfurt) and 🇺🇸 us-east-4 (Virginia)

        - 🧠  Text pipelines and image pipelines become available

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 13, 2024](./release-notes-270)**

    </div>

    <div>

        - [🛒  Azure Marketplace](https://azuremarketplace.microsoft.com/en-us/marketplace/apps/zillizinc1703056661329.zilliz_cloud?tab=PlansAndPrice) goes online

        - 🔌  Pipelines now support connectors

        - 🔄  Pipelines introduce rerankers for search pipelines

        - [📊  Metric monitoring through RESTful API](/reference/restful/query-metrics) is available

        - 🌐  Cross-cloud [data import](/docs/data-import-zero-to-hero) and [migration](/docs/migrate-between-clusters)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 13, 2024](./release-notes-260)**

    </div>

    <div>

        - 🧠  Pipelines now support more embedding models

        - 🎮  The collection playground becomes available on the Zilliz Cloud console

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 18, 2024](./release-notes-250)**

    </div>

    <div>

        - 📥  [Data import](/docs/data-import-zero-to-hero) from Parquet files

        - [🔐  API keys](/docs/manage-api-keys) enhanced with RBAC principles

        - 📊  [Metric boards and alert system](/docs/metrics-alerts-reference) refactored

    </div>

</Grid>

## 2023\{#2023}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 11, 2023](./release-notes-240)**

    </div>

    <div>

        - ☁️  Zilliz Cloud becomes available on Azure with the following regions:

            - **New Region**: 🇺🇸  Azure East US

        - 🚀  Pipelines become available in beta

        - 🔐  RBAC and credential management in your clusters

        - 🛠️  Cluster-related RESTful API endpoints

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[October 17, 2023](./release-notes-230)**

    </div>

    <div>

        - **New Region**: 🇩🇪 AWS Frankfurt (aws-en-central-1)

        - 🚀  Milvus v2.3.x becomes available for public preview

            - [Range search](./range-search)

            - [Upsert](./upsert-entities)

            - [Cosine metric type](./search-metrics-explained)

            - Access control

            - Raw vectors in return

            - [JSON_CONTAINS filter](./json-filtering-operators)

            - [Entity count](/docs/count-entities)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 27, 2023](./release-notes-221)**

    </div>

    <div>

        - 💰  Support for advance pay

        - **New Region**: 🇺🇸 AWS US East 1 (aws-us-east-1)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[September 13, 2023](./release-notes-220)**

    </div>

    <div>

        - [🔄  Data migration across Zilliz Cloud clusters](/docs/offline-migration)

        - [🚀  Easy migration from Elasticsearch](/docs/migrate-from-elasticsearch)

        - [📥  Data import enhancements](/docs/prepare-data-import)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[August 16, 2023](./release-notes-210)**

    </div>

    <div>

        - **New Region**: 🇸🇬 AWS Singapore (ap-southeast-1)

        - **New Region**: 🇸🇬 GCP Singapore (asia-southeast-1)

        - 🔄  Migration support from serverless clusters to dedicated ones

        - 📤  Bulk insert support

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[June 11, 2023](./release-notes-200)**

    </div>

    <div>

        - ☁️  Serverless clusters become available

        - [💰  Zilliz Cloud plan tiers introduced](https://zilliz.com/pricing)

        - 👥  Organization, collaboration and RBAC for access control

        - 🏷️  Partition key for namespacing introduced

        - 📝  Dynamic schema becomes available

        - 📊  New data type: JSON

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[April 6, 2023](./release-notes-110)**

    </div>

    <div>

        - [💰  Pricing calculator](https://zilliz.com/pricing#calculator)

        - 💾  [Back & restore](/docs/create-backup) on GCP

        - [⏰  Custom timezone](/docs/organization-settings)

        - [🔄  Collection renaming](/docs/manage-collections-console)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[March 6, 2023](./release-notes-100)**

    </div>

    <div>

        - **New Region**: 🇺🇸 GCP Oregon (us-west1)

        - ☁️  Zilliz Cloud becomes available on the [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-iqbidum7feuio)

        - [💾  Backup & Restore](/docs/create-backup) becomes available on AWS

        - [🗑️  Recycle bin](/docs/use-recycle-bin) for data continuity strategy

        - 🔄  [Migration from Milvus](/docs/migrate-from-milvus)

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[February 13, 2023](./release-notes-011)**

    </div>

    <div>

        - 📧  Email notifications

        - 📚  In-line guidance for beginners

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[January 10, 2023](./release-notes-010)**

    </div>

    <div>

        - 👁️  Data preview for collections

        - 📚  Demo dataset to help beginners get familiar with vector databases

    </div>

</Grid>

## 2022\{#2022}

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[December 5, 2022](./release-notes-009)**

    </div>

    <div>

        - 🎨  Zilliz Cloud console with new design

        - **New Region**: 🇺🇸 AWS Ohio (us-east-2)

        - 🔐  [Private Link](/docs/setup-a-private-link-aws) becomes available

        - 📥  [Data import](/docs/data-import-zero-to-hero) becomes available

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **[November 18, 2022](./release-notes-008)**

    </div>

    <div>

        - 🚀  Zilliz Cloud opens to the public without invitation

        - ⚡  Capacity-optimized CUs go online

        - 📊  Resource monitors for QPS and query latency

        - 🛠️  AUTOINDEX to simplify indexing

        - ⚡  Optimize the UI performance for a better user experience

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **September 15, 2022**

    </div>

    <div>

        - 🎨  Collection view refactored

        - 🔍  Vector search view refactored

        - 🧑‍💻  Signup with Google becomes available

        - [⚙️  System maintenance settings](/docs/organization-settings) become available

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **August 30, 2022**

    </div>

    <div>

        - 📊  Larger standard vector database.

        - ⚙️  Managing collections on Cloud UI.

        - ⚙️  Managing index on Cloud UI.

        - 🔍  Executing vector search on Cloud UI.

        - 🔐  Disables database access from the Internet by default for security concerns.

        - 🔐  Improves whitelisting experience.

        - 💰  Supports credits.

        - 🚀  Improves Cloud UI for better interaction.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **August 1, 2022**

    </div>

    <div>

        - 👁️  Viewing collections on Cloud UI.

        - 👁️  Viewing collections schema on Cloud UI.

        - ➕  Creating collections on Cloud UI.

        - ➖  Deleting collections on Cloud UI.

        - 👁️  Viewing index on Cloud UI.

        - 🚀  Cloud UI for better interaction.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="25,74">

    <div>

        **July 22, 2022**

    </div>

    <div>

        - **New Region**: 🇺🇸 AWS Oregon (us-west-2)

        - ✅  Supports all Core Milvus features.

        - ⏸️  Supports suspending and resuming vector databases.

        - 📊  Supports viewing basic vector database metrics.

        - 👥  Supports database user management.

        - ➕  Supports creating multiple projects.

        - 🔐  Supports setting IP Whitelist at the project level.

        - 👁️  Supports viewing user operational events.

        - 🔐  Supports enabling MFA with email.

    </div>

</Grid>
