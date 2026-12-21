---
title: "December 2026 Release Notes | Cloud"
slug: /release-notes-2612
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "(placeholder) | Cloud"
type: origin
displayed_sidebar: releasesSidebar
token: cloud-release-notes-2612
sidebar_label: "Dec, 2026"
sidebar_position: 2
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/release-notes-2612/source.md"

---

import Admonition from '@theme/Admonition';
import Grid from '@site/src/components/Grid';

# December 2026 Release Notes

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-21**

    </div>

    <div>

        ## Milvus 3.0 is generally available for Dedicated clusters

        Milvus 3.0 is now the only version you can select when you create an eligible Dedicated cluster on Zilliz Cloud.

        <Admonition type="info" title="Note">

        Clusters compatible with Milvus 3.0.x do not yet support [customer-managed encryption keys (CMEK)](./cmek).

        </Admonition>

        - **All Milvus 3.0 Public Preview features are now generally available.** For details, see the [October 29](./release-notes-2610#milvus-v30x-public-preview) and [December 7](#nested-arrays-and-schema-changes-for-structarray-subfields-public-preview) release notes.

        - **Collection snapshots.** You can take a snapshot manually or set a schedule. You can restore a snapshot to a new collection in the same cluster. For details, see [Manage Snapshots (Console)](./manage-snapshots-console).

        - **Global Cluster conversion.** You can convert an eligible Dedicated cluster compatible with Milvus 3.0.x to a Global Cluster for cross-region disaster recovery. Your existing cluster becomes the primary, and you can add read-only secondary clusters in other regions. For details, see [Convert to a Global Cluster](./manage-cluster#convert-to-a-global-cluster).

        <Admonition type="warning" title="Before you convert">

        You can convert a cluster that has snapshots. After conversion, you can no longer access those snapshots or perform any snapshot operations on the Global Cluster.

        </Admonition>

        ## Milvus 3.0 backups include built index files

        Every new backup of a cluster running Milvus 3.0 includes your data, index definitions, and built index files. You cannot exclude the index files.

        - **Restores can be faster.** During a restore, Zilliz Cloud can reuse compatible index files from the backup instead of rebuilding those indexes. The time saved depends on your workload and index types.

        - **Backup storage charges may increase.** The price per GB-month in your region stays the same. Index files count toward billable backup storage, so charges may increase even if your data volume and retention period stay the same. For details, see [Storage Cost](./storage-cost).

        Existing Milvus 2.6 backups are unchanged. They contain only data and index definitions.

    </div>

</Grid>

<Grid columnSize="2" widthRatios="20,80">

    <div>

        **2026-12-07**

    </div>

    <div>

        ## Manage application identities and API keys with Service Accounts

        Use Service Accounts to give applications and automation their own identities. Assign roles to each Service Account and manage its API keys independently of individual users.

        - **Keep existing applications running.** Zilliz Cloud will associate each existing customized API key with a Service Account and preserve its value, expiration date, and access. Applications can keep using their existing keys through the migration.

        - **Rotate keys without interrupting applications.** Create a replacement key on the same Service Account, switch applications to it, and then remove the old key. The keys share the roles assigned to the Service Account.

        - **Review who can manage keys.** Project Admins can manage the keys of Service Accounts assigned to their projects.

        Existing personal API keys remain linked to their users. New users who need a personal API key must request one after the change.

        For details, refer to [Manage Service Accounts](/docs/manage-service-accounts) and [API Keys](/docs/manage-api-keys).

        ## Choose the Milvus version when creating a Dedicated cluster

        Choose Milvus 2.6 (GA) or, where available, Milvus 3.0 (Public Preview) when you create a Dedicated cluster. The GA version is selected by default.

        - **Console.** Select a version in the **Milvus Version** field on the cluster creation page.

        - **RESTful API.** List the available versions for the target region, then pass the selected `milvusVersion` and `channel` in the `version` object when you create the Dedicated cluster.

        For details, refer to [Create Cluster](/docs/create-cluster).

        ## Download and forward platform audit logs

        Download matching organization-level audit events for offline analysis, or forward events continuously to your logging system.

        - **Download filtered results.** Query up to 90 days at a time and download up to 100,000 matching records per export as CSV or JSON Lines.

        - **Forward organization-wide logs.** An Organization Owner can configure one destination per organization using an available Amazon S3, Google Cloud Storage, Azure Blob Storage, or HTTPS Endpoint integration. Choose JSON, Elastic Common Schema (ECS), or OpenTelemetry (OTel) as the output format.

        - **Include retained events.** The forwarding setup can include historical records that are still retained and have not yet been delivered.

        For details, refer to [Platform Audit Logs](/docs/view-activities) and [Integrate with an HTTPS Endpoint](/docs/integrate-with-https-endpoint).

        ## Monitor Lake-Search activity and usage

        Inspect cluster activity and individual requests in the console, and download the compute usage behind your invoice.

        - **Review cluster activity.** The **Activity** tab shows request volume, outcomes, latency, readiness, and CU activity over time.

        - **Investigate a request.** Open a recorded Search, HybridSearch, or Query request to see the time spent in its request phases.

        - **Review compute runs.** See which requests were grouped under each compute activation.

        - **Download usage details.** Export Query CU or Indexing CU usage for an invoice as CSV.

        For details, refer to [Monitor Lake-Search Clusters](/docs/monitor-lake-search-clusters) and Understand Lake-Search Usage.

        ## Nested arrays and schema changes for StructArray subfields (Public Preview)

        Use the following StructArray Schema changes on Dedicated clusters compatible with Milvus v3.0.x.

        - **Scalar array subfields.** Store multiple scalar values in a single Struct element.

        - **Element-level nullability.** Allow individual Struct elements to have null values in nullable subfields.

        - **Subfield changes on existing collections.** Add a nullable subfield to an existing StructArray or drop a subfield you no longer use.

        To join the preview, create a Dedicated cluster running Milvus 3.0 or upgrade an eligible Dedicated cluster to Milvus 3.0. For details, refer to [Create a StructArray Field](/docs/create-struct-array) and [StructArray Limits](/docs/struct-array-limits).

        ## Use a Dedicated collection as an External Collection source (Public Preview)

        Lake-Search can query a regular collection in a Dedicated cluster without an export to object storage. The target Lake-Search database and the source cluster must be in the same project and region. This capability is available on Enterprise SaaS in supported AWS regions.

        - **Configure the source.** Use an SDK or the RESTful API to point `external_source` to the Dedicated collection on a compatible Milvus v3.0.x cluster.

        - **Project selected fields.** You can map supported Struct and Array fields and select StructArray subfields from the source collection.

        - **Refresh the collection.** Refresh your External Collection to pick up changes from the source. Use an API key with read access to the source and read and write access to the target.

        For details, refer to [Use a Collection from a Dedicated Cluster as Data Source](/docs/use-collection-from-a-dedicated-cluster-as-data-source) and [External Collection Limits](/docs/external-collection-limits).

        ## BYOC encryption, storage, and migration

        BYOC expands storage and encryption controls on Microsoft Azure and adds more ways to bring existing data into your clusters.

        - **Per-cluster storage on Microsoft Azure.** Use the Terraform provider's `bucket_info` setting to assign an existing Azure Blob Storage container when you create a Dedicated BYOC cluster. For details, refer to [Use Custom Buckets](/docs/byoc/use-custom-bucket-azure).

        - **Vector Transport Service.** Migrate vector data from Qdrant, Chroma, or Elasticsearch into BYOC clusters.

        - **External Volume import and migration.** Import data from an External Volume using the console or REST API, or use the console to migrate Milvus backup files stored in an External Volume. For volume setup, refer to [External Volumes](/docs/byoc/external-volume).

        ## Enhancements

        - **Import data into a Global Cluster.** Run the import on the primary cluster. Zilliz Cloud replicates the imported data to secondary clusters. For details, refer to [Global Cluster Explained](/docs/global-cluster-explained).

        - **Upload files to a Managed Volume from the console.** On the volume's **Files** tab, click **Upload Files** to upload local files or a folder. For details, refer to [Managed Volumes](/docs/managed-volume).

        - **Choose index build levels during offline migration.** When migrating between Zilliz Cloud organizations under the same account, choose Capacity-first, Balanced, or Precision-first for eligible indexed FloatVector, Float16Vector, and BFloat16Vector fields. For details, refer to [Offline Migration](/docs/offline-migration#getting-started).

        - **Compare cluster activity from the cluster list.** Review cluster load and status in the existing cluster list, then open cluster or collection metrics for details. For details, refer to [View Metric Charts](/docs/view-cluster-metric-charts).

        - **External Collections on Microsoft Azure.** You can request access to object-storage External Collections in supported Microsoft Azure regions. For details, refer to [Cloud Providers & Regions](/docs/cloud-providers-and-regions#feature-availability-by-region).

        - **Lake-Search metering on Google Cloud and Microsoft Azure.** Lake-Search now meters storage and storage requests in supported Google Cloud and Microsoft Azure regions. For details, refer to [Lake-Search Cost](/docs/lake-search-cost).

        - **Schedule collection snapshots (On Request).** Once the feature is enabled, use the Zilliz Cloud console to automatically create point-in-time snapshots of individual collections on eligible Dedicated clusters. In the collection's **Snapshots** tab, set a schedule and time zone. Snapshots are kept for 7 days by default, with retention configurable up to 30 days. To request access, [contact Zilliz Cloud Support](https://support.zilliz.com/hc/en-us). For details, refer to [Manage Snapshots (Console)](/docs/manage-snapshots-console).

        - **Filter by vector availability.** On supported Milvus 3.0.x clusters, use `IS NULL` and `IS NOT NULL` in query and search filters on ordinary vector fields. For example, query with `embedding IS NULL` to find entities that still need embeddings. For details, refer to [Basic Operators](/docs/basic-filtering-operators).

        - **Multi-stage reranking with Function Chain (Public Preview).** In the Milvus 3.0 Public Preview for Dedicated clusters, you can use the Python SDK to combine vector similarity with signals such as popularity and freshness in a single search request, then sort and limit the results. For details, refer to [Multi-Stage Reranking](/docs/multi-stage-reranking).

    </div>

</Grid>
