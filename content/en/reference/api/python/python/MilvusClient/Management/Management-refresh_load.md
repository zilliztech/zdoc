---
title: "refresh_load() | Python"
slug: /python/python/Management-refresh_load
sidebar_label: "refresh_load()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation loads the unloaded data of a loaded collection into memory. | Python"
type: docx
token: X3NXdtC2koiAxyxhcUBcv38Wnsh
sidebar_position: 12
keywords: 
  - rag llm architecture
  - private llms
  - nn search
  - llm eval
  - zilliz
  - zilliz cloud
  - cloud
  - refresh_load()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# refresh_load()

This operation loads the unloaded data of a loaded collection into memory.

## Request Syntax\{#request-syntax}

```python
refresh_load(
    collection_name: str,
    timeout: Optional[str] = None
)
```

**PARAMETERS:**

- **collection_name** (*str*)

    **[REQUIRED]**

    The name of the target collection of this operation.

- **timeout** (*float* | *None*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

**RETURN TYPE:**

*NoneType*

**RETURNS:**

None

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# 3. Refresh the load status of the collection
client.refresh_load(
    collection_name="test_collection"
)
```

## Related methods\{#related-methods}

- [get_load_state()](./Management-get_load_state)

- [load_collection()](./Management-load_collection)

- [release_collection()](./Management-release_collection)

