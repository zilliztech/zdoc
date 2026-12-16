---
title: "External Migration Basics | Cloud"
slug: /external-migration-basics
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: FALSE
description: "External migration simplifies the process of moving your vector databases and search systems to Zilliz Cloud. Whether you're migrating from vector databases like Pinecone and Qdrant, or from search engines with vector capabilities like Elasticsearch and OpenSearch, Zilliz Cloud provides migration tools to ensure data integrity while minimizing migration complexity. | Cloud"
type: origin
displayed_sidebar: default
token: cloud-external-migration-basics
sidebar_label: "External Migration Basics"
sidebar_position: 32
custom_edit_url: "https://github.com/zilliztech/zdoc/edit/master/cloud-docs/guides/pages/external-migration-basics/source.md"

---

import Admonition from '@theme/Admonition';
import Supademo from '@site/src/components/Supademo';
import Procedures from '@site/src/components/Procedures';

# External Migration Basics

External migration simplifies the process of moving your vector databases and search systems to Zilliz Cloud. Whether you're migrating from vector databases like Pinecone and Qdrant, or from search engines with vector capabilities like Elasticsearch and OpenSearch, Zilliz Cloud provides migration tools to ensure data integrity while minimizing migration complexity.

## Supported data sources\{#supported-data-sources}

Zilliz Cloud supports migration from leading vector databases and search platforms:

| Data Source | Type | Key Features |
| --- | --- | --- |
| [Pinecone](./migrate-from-pinecone) | Vector database | Serverless indexes with similarity search |
| [Qdrant](./migrate-from-qdrant) | Vector database | Open-source engine, cloud and self-hosted |
| [Elasticsearch](./migrate-from-elasticsearch) | Search engine | Dense vector support with full-text search |
| [PostgreSQL](./migrate-from-pgvector) | Relational database | Vector extension (pgvector) support |
| [Tencent Cloud VectorDB](./migrate-from-tencent-cloud) | Managed service | Managed vector database service |
| [OpenSearch](./migrate-from-opensearch) | Search platform | KNN plugin with vector capabilities |
| [Chroma](./migrate-from-chroma) | Vector database | Chroma Cloud and self-hosted deployments |

## Core capabilities\{#core-capabilities}

Our migration tools provide extensive configuration options to ensure your data structure fits perfectly on Zilliz Cloud:

<table>
   <tr>
     <th><p>Feature Category</p></th>
     <th><p>Capability</p></th>
     <th><p>Description</p></th>
   </tr>
   <tr>
     <td rowspan="4"><p><strong>Schema control</strong></p></td>
     <td><p>Field name customization</p></td>
     <td><p>Rename fields during migration to match your preferred naming style</p></td>
   </tr>
   <tr>
     <td><p>Dynamic to fixed fields</p></td>
     <td><p>Convert flexible metadata into fixed, structured fields for better performance.</p><p>If your metadata includes text, converting it to a fixed field will create a <code>VARCHAR</code> field. This enables Full Text Search on that text. For details, refer to <a href="./full-text-search">Full Text Search</a>.</p></td>
   </tr>
   <tr>
     <td><p>Additional fields</p></td>
     <td><p>Add new fields beyond source data to accommodate evolving requirements</p></td>
   </tr>
   <tr>
     <td><p>Data type mapping</p></td>
     <td><p>Zilliz Cloud detects and maps field types automatically, with option to adjust manually</p></td>
   </tr>
   <tr>
     <td rowspan="3"><p><strong>Collection setup</strong></p></td>
     <td><p>Smart naming</p></td>
     <td><p>By default, Zilliz Cloud retains the source table name for the target collection; if a duplicate name is detected, the system issues an error alert so the user can rename it. For naming‐rule conflicts, such as when a source table name contains a hyphen (<code>-</code>), Zilliz Cloud will either automatically convert the hyphen (<code>-</code>) to an underscore (<code>_</code>) or raise an error prompting the user to adjust, depending on the data source</p></td>
   </tr>
   <tr>
     <td><p>Shard configuration</p></td>
     <td><p>Set up data distribution to match how you plan to query your data</p></td>
   </tr>
   <tr>
     <td><p>Partition strategies</p></td>
     <td><p>Organize data using either automatic partitioning or custom groupings</p></td>
   </tr>
   <tr>
     <td rowspan="2"><p><strong>Data integrity</strong></p></td>
     <td><p>Primary key handling</p></td>
     <td><p>Create, keep, or modify unique identifiers for your records</p></td>
   </tr>
   <tr>
     <td><p>Field attributes</p></td>
     <td><p>Set whether fields can contain null values and define default values</p></td>
   </tr>
   <tr>
     <td></td>
     <td><p>Validation checks</p></td>
     <td><p>Access detailed migration reports showing migration details</p></td>
   </tr>
   <tr>
     <td><p><strong>Full Text Search</strong></p></td>
     <td><p>Enable Full Text Search for <strong>VARCHAR</strong> fields during migration</p></td>
     <td><p>Configure in <strong>Advanced settings</strong> → <strong>Function</strong> to enable Full Text Search for <strong>VARCHAR</strong> fields during migration.</p><p>If the source contains text in metadata, use <strong>Convert to Fixed Field</strong> to create <strong>VARCHAR</strong> from text metadata. See <a href="./full-text-search">Full Text Search</a> for details.</p></td>
   </tr>
</table>

**Index creation control**: Automatically create indexes after migration, or skip index creation and build indexes later. Configure this for the migration job in **Index settings** at the final confirmation step.

## Migration process\{#migration-process}

The migration follows a three-phase approach designed to ensure data integrity and provide visibility throughout the process:

![TlBawqVufhMN4BbNzdXcNQjpnVb](https://zdoc-images.s3.us-west-2.amazonaws.com/TlBawqVufhMN4BbNzdXcNQjpnVb.png)

### Phase 1: Connect & configure\{#phase-1-connect-and-configure}

1. **Establish connection**: Provide authentication credentials (API keys, connection strings) to access your source system and test connection

1. **Select source data**: Choose specific indexes, collections, or tables to migrate

1. **Configure target**: Select your Zilliz Cloud cluster and database as the destination

### Phase 2: Review & configure\{#phase-2-review-and-configure}

Review the schema mappings and shard settings, then choose the index creation setting before submitting the migration job.

#### Schema mapping\{#schema-mapping}

- **Automatic detection**: The system identifies vector fields, scalar fields, and metadata

- **Field customization**: Adjust field names and types as needed

- **Type conversion**: Review and confirm data type mappings between source and target

- **Advanced options**: Configure shards, partition keys, and nullable fields based on your requirements

#### Shard setting\{#shard-setting}

For optimal performance, configure shards based on your data volume:

- **Small datasets** (≤100M rows): Single shard typically sufficient

- **Large datasets** (>1B rows): [Contact support](https://zilliz.com/contact-sales) for optimal shard configuration

#### Index settings\{#index-settings}

At the final confirmation step, use **Index settings** to choose how this migration job handles indexes for the target collections.

- **Create indexes after migration** is enabled by default. Leave it on to automatically create indexes according to the existing migration rules.

- Turn it off to skip index creation and build indexes later, for example during a planned maintenance window.

<Admonition type="info" title="Note">

If you turn off Create indexes after migration, no vector or scalar indexes are created by the migration job. Migrated collections remain Unloaded and cannot be searched or queried until you manually create indexes and load the collections.

</Admonition>

Review the index setting in the confirmation information before clicking **Migrate**.

### Phase 3: Migrate & verify\{#phase-3-migrate-and-verify}

Once configuration is complete, execute the migration and track progress:

- **Real-time monitoring**: Track migration status through the Jobs page

- **Progress indicators**: View rows migrated, error counts, and estimated completion time

- **Error handling**: Review detailed code logs if issues occur

- **Validation**: Automatic row count verification ensures data completeness

## Post-migration\{#post-migration}

After the migration completes successfully, follow the steps below before running searches or queries. If you skipped index creation, the job details show **Indexes skipped**.

1. **Check indexes.** If you left **Create indexes after migration** on, verify that automatic index creation succeeded. If you turned it off, manually create indexes on all vector fields. Create scalar indexes as needed for your workload. For index configuration, see [AUTOINDEX Explained](./autoindex-explained).

1. **Load the collection.** Once index creation is complete, manually load the collection and wait until it is loaded. This step is required whether indexes were created automatically or manually. See [Load & Release](./load-release-collections).

1. **Validate the migrated data.** Compare collection and entity counts with the source and run sample searches or queries before directing application traffic to the target.

## Limitations\{#limitations}

Before starting your migration, be aware of these common limitations that apply across all supported data sources:

| Consideration | Impact | Solution |
| --- | --- | --- |
| Empty source data | Cannot select empty indexes/tables | Ensure source contains data before migrating |
| Vector field requirements | Collections must contain vector data | Verify your source has vector fields before migration |
| Unsupported data types | Some specialized data types may not transfer | Review platform-specific guides for data type mappings |

## Getting started\{#getting-started}

Ready to migrate your data to Zilliz Cloud?

### Access migration portal\{#access-migration-portal}

<Procedures>

1. Log in to the [Zilliz Cloud console](https://cloud.zilliz.com/login)

1. Navigate to **Migrations** and choose your source platform

1. Follow the guided workflow to complete your migration

</Procedures>

<Supademo id="cmvrvm4tz0qmaqmpsb3co5opk" title=""  />

### Configure Full Text Search for text data\{#configure-full-text-search-for-text-data}

If your source contains text, you can configure Full Text Search during migration to improve text retrieval. See [Full Text Search](./full-text-search) for details.

<Supademo id="cmhmruu9p0cp7dqxahn1vdnbb" title="Zilliz Cloud - Configure Full Text Search" />

<Procedures>

1. Add a `VARCHAR` field and a `SPARSE_FLOAT_VECTOR` field to the collection schema.

1. Scroll down to **Advanced Settings** and click **+ Full Text Search**.

1. Configure the full text search settings:

    - Select the `VARCHAR` field as the input field.

    - Select an analyzer.

    - Select the function type.

    - Select the `SPARSE_FLOAT_VECTOR` field as the output field.

</Procedures>

## Platform-specific migration guides\{#platform-specific-migration-guides}

For source-specific prerequisites, data type mappings, and handling rules, see the following guides:

- [Migrate from Pinecone to Zilliz Cloud](./migrate-from-pinecone)

- [Migrate from Qdrant to Zilliz Cloud](./migrate-from-qdrant)

- [Migrate from Elasticsearch to Zilliz Cloud](./migrate-from-elasticsearch)

- [Migrate from PostgreSQL to Zilliz Cloud](./migrate-from-pgvector)

- [Migrate from Tencent Cloud to Zilliz Cloud](./migrate-from-tencent-cloud)

- [Migrate from OpenSearch to Zilliz Cloud](./migrate-from-opensearch)

- [Migrate from Chroma to Zilliz Cloud](./migrate-from-chroma)
