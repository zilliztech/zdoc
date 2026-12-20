---
title: "drop_snapshot() | Python"
slug: /python/python/Snapshot-drop_snapshot
sidebar_label: "drop_snapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation permanently deletes a snapshot. Once dropped, the snapshot data cannot be recovered. | Python"
type: docx
token: UknCdYmtRoVIZ9xWcLnc02b0ndZ
sidebar_position: 3
keywords: 
  - information retrieval
  - dimension reduction
  - hnsw algorithm
  - vector similarity search
  - zilliz
  - zilliz cloud
  - cloud
  - drop_snapshot()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_snapshot()

This operation permanently deletes a snapshot. Once dropped, the snapshot data cannot be recovered.

## Request Syntax\{#request-syntax}

```python
drop_snapshot(
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    timeout: Optional[float] = None,
    **kwargs
) -> None
```

**PARAMETERS:**

- **snapshot_name** (*str*)
**[REQUIRED]**
The name of the snapshot to drop.

- **collection_name** (*str*)
**[REQUIRED]**
The name of the collection the snapshot belongs to.

- **db_name** (*str*)
The name of the database that holds the collection. If this parameter is left empty, the default database is used.

- **timeout** (*Optional[float]*)
An optional duration of time in seconds to allow for the RPC.

**RETURN TYPE:**

*None*

**RETURNS:**

None

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    If the snapshot does not exist or the operation fails.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

client.drop_snapshot(snapshot_name="backup_20260401", collection_name="my_collection")
```
