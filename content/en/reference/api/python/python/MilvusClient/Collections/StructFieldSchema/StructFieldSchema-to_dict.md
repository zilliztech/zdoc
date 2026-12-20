---
title: "to_dict() | Python"
slug: /python/python/StructFieldSchema-to_dict
sidebar_label: "to_dict()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation converts a StructFieldSchema object to a dictionary representation. | Python"
type: docx
token: Q2ArdGwoDoZcAxxsVTRcqrudnvg
sidebar_position: 4
keywords: 
  - What is unstructured data
  - Vector embeddings
  - Vector store
  - open source vector database
  - zilliz
  - zilliz cloud
  - cloud
  - to_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# to_dict()

This operation converts a **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** object to a dictionary representation.

## Request Syntax\{#request-syntax}

```python
to_dict()
```

**PARAMETERS:**

None

**RETURN TYPE:**

*dict*

**RETURNS:**

The dictionary representation of the collection schema.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import StructFieldSchema, FieldSchema, DataType  

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768,
)

varchar = FieldSchema(
    name="varchar",
    dtype=DataType.VARCHAR,
    max_length=512
)

# Create a StructFieldSchema with field schemas

schema = StructFieldSchema()
schema.add_field(
    field_name="vector",
    datatype=DataType.FLOAT_VECTOR,
    dim=768,
)
schema.add_field(
    field_name="varchar",
    datatype=DataType.VARCHAR,
    max_length=512
)

# Call to_dict() to get a dictionary representation of the schema 

schema_dict = schema.to_dict()  
```
