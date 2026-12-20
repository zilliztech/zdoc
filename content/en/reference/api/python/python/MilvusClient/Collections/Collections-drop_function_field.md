---
title: "drop_function_field() | Python"
slug: /python/python/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation removes a function field from an existing collection it drops the bound function, the field, and its backing index. | Python"
type: docx
token: UxyedGPErolaikxcssgc2IF1nAh
sidebar_position: 7
keywords: 
  - llm hallucinations
  - hybrid search
  - lexical search
  - nearest neighbor search
  - zilliz
  - zilliz cloud
  - cloud
  - drop_function_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_function_field()

This operation drops a function and its output field from a collection. The output field and its index are removed together with the function.

<Admonition type="info" icon="📘" title="Notes">

This does not apply to external collections.

</Admonition>

## Request Syntax\{#request-syntax}

```python
client.drop_function_field(
    collection_name: str,
    function_name: str,
    timeout: Optional[float] = None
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

client.drop_function_field(
    collection_name="my_collection",
    function_name="bm25",
)
```

## Related methods\{#related-methods}

- [add_function_field()](./Collections-add_function_field)

- [alter_collection_function()](./Collections-alter_collection_function)
