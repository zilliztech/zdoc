---
title: "list_snapshots() | Python"
slug: /python/python/Snapshot-list_snapshots
sidebar_label: "list_snapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation lists all snapshot names. Optionally filter by collection name to list snapshots belonging to a specific collection. | Python"
type: docx
token: WgmLdM6nUogd7LxGtmfc5dBKnku
sidebar_position: 6
keywords: 
  - milvus vector database
  - milvus db
  - milvus vector db
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - cloud
  - list_snapshots()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_snapshots()

This operation lists all snapshot names. Optionally filter by collection name to list snapshots belonging to a specific collection.

## Request Syntax\{#request-syntax}

```python
list_snapshots(
    collection_name: str = "",
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> List[str]
```

**PARAMETERS:**

- **collection_name** (*str*)
An optional collection name to filter snapshots. If empty, all snapshots are listed.

- **db_name** (*str*)
An optional database name to filter snapshots. If empty, the default database is used.

- **timeout** (*Optional[float]*)
An optional duration of time in seconds to allow for the RPC.

**RETURN TYPE:**

*List[str]*

**RETURNS:**

A list of snapshot names.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    If the operation fails.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# List all snapshots for a specific collection
snapshots = client.list_snapshots(collection_name="my_collection")
print(snapshots)
# ['backup_20260401', 'backup_20260418']

# List snapshots for another collection
all_snapshots = client.list_snapshots(collection_name="my_other_collection")
```
