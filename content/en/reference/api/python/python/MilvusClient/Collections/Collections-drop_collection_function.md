---
title: "drop_collection_function() | Python"
slug: /python/python/Collections-drop_collection_function
sidebar_label: "drop_collection_function()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation drops an existing function from the collection. | Python"
type: docx
token: MFoOd3DJEoRgbnxgAOdcVlecnQc
sidebar_position: 24
keywords: 
  - rag llm architecture
  - private llms
  - nn search
  - llm eval
  - zilliz
  - zilliz cloud
  - cloud
  - drop_collection_function()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_collection_function()

<Admonition type="warning" icon="🚧" title="Warning">

**Deprecated in PyMilvus v3.0.1 or later.**

This method is deprecated because Milvus 3.0 and later do not support dropping a function separately. Use [`drop_function_field()`](./Collections-drop_function_field) instead, which also removes the function's output field and its index.

</Admonition>

This operation drops an existing function from the collection.

<Admonition type="info" icon="📘" title="Notes">

This does not apply to external collections.

</Admonition>

## Request Syntax\{#request-syntax}

```python
client.drop_collection_function(
    collection_name: str,
    function_name: str,
    timeout: float = None,
    **kwargs
)
```

**PARAMETERS:**

- **collection_name** (*str*)

    **[REQUIRED]**

    The name of the collection.

- **function_name** (*str*)

    **[REQUIRED]**

    The name of the function to drop.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

- **kwargs** (*dict*)

    Optional additional parameters.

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

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.drop_collection_function(
    collection_name="my_collection",
    function_name="bm25",
)
```
