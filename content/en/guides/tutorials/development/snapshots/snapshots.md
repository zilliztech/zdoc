---
title: "Snapshots | Cloud"
slug: /snapshots
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Use snapshots to capture point-in-time collection states for rollback, versioning, and testing. | Cloud"
type: origin
displayed_sidebar: default
token: shared-snapshots
sidebar_label: "Snapshots"
sidebar_position: 15
custom_edit_url: "https://github.com/milvus-io/milvus-docs/edit/v3.0.x/site/en/userGuide/search-query-get/snapshots.md"

---

import DocCardList from '@theme/DocCardList';

# Snapshots

A snapshot is a point-in-time image of a Zilliz Cloud collection. It captures the collection's state at a specific timestamp and stores only metadata and manifest files, such as the schema, indexes, and vector data files (binlogs), for efficient storage and restoration.

Snapshots are not a substitute for backups. They are quick to create and restore, making them suitable for short-term needs such as fast rollbacks, versioning, and testing (**days to weeks**), whereas backups are independent, complete copies stored separately for long-term disaster recovery (**weeks to years**) and better protection against total storage failure.

To create backups, refer to [Create Backup](./create-backup).

## Snapshot anatomy\{#snapshot-anatomy}

Zilliz Cloud implements a manifest-based snapshot architecture for efficient point-in-time capture, storage, and restoration of data without duplicating the actual vector data. The architecture separates metadata management from physical data storage, enabling lightweight snapshots that reference existing segment files in object storage.

When you create a snapshot for a collection, Zilliz Cloud collects the following:

- **Snapshot metadata**

    It provides basic information for creating the snapshot, including the snapshot name and description, the target collection ID, and the time point at which the snapshot is created.

- **Collection description**

    It contains the description of the target collection, including its schema definition, partition information, and properties.

- **Index information**

    It stores the index metadata and the paths to index files.

- **Segment data**

    It captures the vector data files (binlogs), deletion logs (deltalogs), and index files.

Among the above information, Zilliz Cloud generates an Apache Avro manifest file for each segment and stores the snapshot metadata, collection description, index information, and the paths to the manifest files in a JSON file. The following diagram illustrates the snapshot folder structure.

```text
snapshots/{collection_id}/
├── metadata/
│   └── {snapshot_id}.json         # Snapshot metadata (JSON format)
│
└── manifests/
    └── {snapshot_id}/             # Directory for each snapshot
        ├── {segment_id_1}.avro    # Individual segment manifest (Avro format)
        ├── {segment_id_2}.avro
        └── ...
```

Creating a snapshot usually takes milliseconds, and restoring it takes seconds to minutes, depending on the data volume.

## Storage impacts and considerations\{#storage-impacts-and-considerations}

Once Zilliz Cloud references a segment or index file in a snapshot, it does not garbage-collect those files unless you drop the snapshot. Snapshots consume storage proportional to the size of the target collections, and object storage costs apply to snapshot retention. In extreme cases, a single snapshot can even double your object storage costs. You are advised to

- Remove old snapshots regularly to save storage.
- Use descriptive names and descriptions for future reference.
- Always verify snapshot creation and restoration results.
- Track snapshot creation timestamps and storage usage for monitoring and troubleshooting.
- Store restoration job IDs for monitoring and troubleshooting.

## Limits and restrictions\{#limits-and-restrictions}

<NextChannel action="exclude">

- Snapshots become immutable after creation.
- You can restore a snapshot only to a new collection within the same cluster as the original.
- Restored collections retain the same schema, number of shards, and partition count.
- Restored historical data may conflict with TTL policies. You are advised to disable TTL or adjust TTL settings before creating snapshots.
- To use a snapshot as a `milvus-table` external source on Zilliz Cloud, point `external_source` to the source collection with the `milvus://` scheme (`milvus://<instance_id>/<db_name>/<collection_name>`) — see [Create an External Collection](./create-external-collection). Snapshots of external collections cannot be used as sources.
- Snapshots are available on Dedicated clusters compatible with Milvus 3.0.x. They are enabled by default and do not require an access request.
- Snapshots are unavailable on Global Clusters. If you convert a Dedicated cluster to a Global Cluster, any snapshots created before the conversion become unavailable.

</NextChannel>

<NextChannel action="include">

- Snapshots become immutable after creation.
- A snapshot can be restored only to a new collection that does not exist yet. Within a cluster, a snapshot restores only alongside its source storage; to move a snapshot to other storage or another cluster, export it first and restore the exported bundle (see [Manage Snapshots](./manage-snapshots)).
- Restored collections retain the same schema, number of shards, and partition count.
- Restored historical data may conflict with TTL policies. You are advised to disable TTL or adjust TTL settings before creating snapshots.
- To use a snapshot as a `milvus-table` external source on Zilliz Cloud, point `external_source` to the source collection with the `milvus://` scheme (`milvus://<instance_id>/<db_name>/<collection_name>`) — see [Create an External Collection](./create-external-collection). Snapshots of external collections cannot be used as sources.
- Snapshots are available on Dedicated clusters compatible with Milvus 3.0.x. They are enabled by default and do not require an access request.
- Snapshots are unavailable on Global Clusters. If you convert a Dedicated cluster to a Global Cluster, any snapshots created before the conversion become unavailable.

</NextChannel>

## Further readings\{#further-readings}

<DocCardList />
