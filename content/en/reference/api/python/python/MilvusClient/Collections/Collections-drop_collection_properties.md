---
title: "drop_collection_properties() | Python"
slug: /python/python/Collections-drop_collection_properties
sidebar_label: "drop_collection_properties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation drops the specified collection properties. | Python"
type: docx
token: HTnvdQ8SbodURtxPEv5cURL0n5b
sidebar_position: 12
keywords: 
  - multimodal vector database retrieval
  - Retrieval Augmented Generation
  - Large language model
  - Vectorization
  - zilliz
  - zilliz cloud
  - cloud
  - drop_collection_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_collection_properties()

This operation drops the specified collection properties.

<Admonition type="info" icon="📘" title="Notes">

This does not apply to external collections.

</Admonition>

## Request Syntax\{#request-syntax}

```python
drop_collection_properties(
    self,
    collection_name: str,
    property_keys: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **collection_name** (*str*)

    The name of the target collection.

- **property_keys** (*List[str]*)

    The names of the properties to drop in a list. Possible values are as follows:

    - `collection.ttl.seconds`

    - `ttl_field`

    - `mmap.enabled`

    - `partitionkey.isolation`

- **timeout** (*Optional[float]*)

    The timeout duration for this operation.

    Setting this to None indicates that this operation timeouts when any response arrives or any error occurs.

**RETURN TYPE:**

*NoneType*

**RETURNS:**

*None*

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation, especially when the specified alias does not exist.

## Example\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection and set its properties
client.create_collection(
    collection_name="my_collection",
    dimension=5
)
client.release_collection(collection_name="my_collection")
client.alter_collection_properties(
    collection_name="my_collection",
    properties={"mmap.enabled": True, "collection.ttl.seconds": 500}
)

# Drop the properties
property_keys = ["mmap.enabled", "collection.ttl.seconds"]

client.drop_collection_properties(
    collection_name="my_collection", 
    property_keys=property_keys
)
```

