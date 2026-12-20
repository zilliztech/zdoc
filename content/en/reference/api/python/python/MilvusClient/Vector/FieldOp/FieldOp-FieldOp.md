---
title: "FieldOp | Python"
slug: /python/python/FieldOp-FieldOp
sidebar_label: "FieldOp"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"Factory class for field-level partial-update operations. | Python"
type: docx
token: LKTzdLal1oEAJYxzEWJcfgkgnhb
sidebar_position: 3
keywords: 
  - Retrieval Augmented Generation
  - Large language model
  - Vectorization
  - k nearest neighbor algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - FieldOp
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldOp

Factory class for field-level partial-update operations.

**RETURN TYPE:**

*FieldOp*

**RETURNS:**

Factory class whose static methods create field partial-update operation messages.

The available factory methods are:

- [replace()](./FieldOp-replace): Creates a REPLACE operation, equivalent to omitting the operation.
- [path_replace()](./FieldOp-path_replace): Creates a PATH_REPLACE operation that replaces a value selected by a path relative to the parent field. Available in PyMilvus v3.0.3 or later.
- [array_append()](./FieldOp-array_append): Creates an ARRAY_APPEND operation that appends elements to the current array.
- [array_remove()](./FieldOp-array_remove): Creates an ARRAY_REMOVE operation that removes matching elements from the current array.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**
Raised when the server rejects the request or the RPC fails. Inspect the server error message for exact failure details.

## Example\{#example}

Uses FieldOp.array_append() to append values instead of replacing the existing array.

```python
from pymilvus import FieldOp, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with an ARRAY field and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="tags", datatype=DataType.ARRAY, element_type=DataType.VARCHAR, max_capacity=10, max_length=64)
client.create_collection(collection_name="book_chunks", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="AUTOINDEX", metric_type="COSINE")
client.create_index(collection_name="book_chunks", index_params=index_params)
client.load_collection(collection_name="book_chunks")

client.upsert(
    collection_name="book_chunks",
    data=[{"id": 1, "vector": [0.1, 0.2, 0.3], "tags": ["science"]}],
    field_ops={"tags": FieldOp.array_append()},
)
```
