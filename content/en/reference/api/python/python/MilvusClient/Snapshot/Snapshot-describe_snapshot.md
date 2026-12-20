---
title: "describe_snapshot() | Python"
slug: /python/python/Snapshot-describe_snapshot
sidebar_label: "describe_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation retrieves detailed metadata about a specific snapshot, including the source collection, partition names, creation timestamp, and storage location. | Python"
type: docx
token: GF0yd9S4RoImivxbIlPcicEynQb
sidebar_position: 2
keywords: 
  - Embedding model
  - image similarity search
  - Context Window
  - Natural language search
  - zilliz
  - zilliz cloud
  - cloud
  - describe_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_snapshot()

This operation retrieves detailed metadata about a specific snapshot, including the source collection, partition names, creation timestamp, and storage location.

## Request Syntax\{#request-syntax}

```python
describe_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> SnapshotInfo
```

**PARAMETERS:**

- **snapshot_name** (*str*)
**[REQUIRED]**
The name of the snapshot to describe.

- **collection_name** (*str*)
**[REQUIRED]**
The name of the collection the snapshot belongs to.

- **db_name** (*str*)
The name of the database that holds the collection. If this parameter is left empty, the default database is used.

- **timeout** (*Optional[float]*)
An optional duration of time in seconds to allow for the RPC.

**RETURN TYPE:**

*SnapshotInfo*

**RETURNS:**

A dataclass containing snapshot metadata with the following fields:

```python
{
    'name': str,
    'description': str,
    'collection_name': str,
    'partition_names': List[str],
    'create_ts': int,
    's3_location': str
}
```

**PARAMETERS:**

- **name** (*str*)

    The snapshot name.

- **description** (*str*)

    The snapshot description.

- **collection_name** (*str*)

    The source collection name.

- **partition_names** (*List[str]*)

    List of partition names included in the snapshot.

- **create_ts** (*int*)

    Creation timestamp in milliseconds.

- **s3_location** (*str*)

    S3 storage location of the snapshot data.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    If the snapshot does not exist or the operation fails.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

info = client.describe_snapshot(snapshot_name="backup_20260418", collection_name="my_collection")
print(f"Snapshot: {info.name}")
print(f"Collection: {info.collection_name}")
print(f"Partitions: {info.partition_names}")
print(f"Created at: {info.create_ts}")
print(f"S3 location: {info.s3_location}")
```
