---
title: "alter_collection_field() | Python"
slug: /python/python/Collections-alter_collection_field
sidebar_label: "alter_collection_field()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation changes the specified collection field parameters. | Python"
type: docx
token: JdR3dVpCaoq6s2xSFmsc0e13nnh
sidebar_position: 2
keywords: 
  - What are vector embeddings
  - vector database tutorial
  - how do vector databases work
  - vector db comparison
  - zilliz
  - zilliz cloud
  - cloud
  - alter_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_collection_field()

This operation changes the specified collection field parameters.

<Admonition type="info" icon="📘" title="Notes">

This does not apply to external collections.

</Admonition>

## Request Syntax\{#request-syntax}

```python
alter_collection_field(
    collection_name: str, 
    field_name: str, 
    field_params: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **collection_name** (*str*)

    The name of the target collection.

- **field_name** (*str*)

    The name of the target field.

- **field_params** (*dict*)

    The field parameters to change. The properties not mentioned remain unchanged. Possible parameters vary with the field type. 

    - **mmap_enabled** (*bool*)

        Whether Milvus maps the field data into memory instead of fully loading it. For details, refer to MMap-enabled Data Storage.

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
from pymilvus import MilvusClient, DataType

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection with a VARCHAR field
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="my_varchar", datatype=DataType.VARCHAR, max_length=1000)
schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
client.create_collection(collection_name="my_collection", schema=schema)

# 3. Alter the field parameters
field_params = {"max_length": 1500}

client.alter_collection_field(
    collection_name="my_collection", 
    field_name="my_varchar",
    field_params=field_params
)
```

