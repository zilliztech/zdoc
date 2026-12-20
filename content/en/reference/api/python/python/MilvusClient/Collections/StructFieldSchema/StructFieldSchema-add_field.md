---
title: "add_field() | Python"
slug: /python/python/StructFieldSchema-add_field
sidebar_label: "add_field()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation adds a field to the schema of a struct element in an array of structs field. | Python"
type: docx
token: ACHhd1AsKoJaHIxqnNfcV8ljnpd
sidebar_position: 1
keywords: 
  - what is milvus
  - milvus database
  - milvus lite
  - milvus benchmark
  - zilliz
  - zilliz cloud
  - cloud
  - add_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_field()

This operation adds a field to the schema of a struct element in an array of structs field.

## Request Syntax\{#request-syntax}

```python
add_field(
    field_name: str,
    datatype: DataType
)
```

**PARAMETERS:**

- **field_name** (*string*)

    **[REQUIRED]**

    The name of the field.

- **[datatype](./Collections-DataType)** (*[DataType](./Collections-DataType)*)

    **[REQUIRED]**

    The data type of the field.

    You can choose from the following options when selecting a data type for different fields. For details, refer to [Array of Structs](https://milvus.io/docs/array-of-structs.md).

    An `DataType.ARRAY` sub-field requires a scalar `element_type` and `max_capacity`. Available in PyMilvus v3.0.3 or later.

- **max_length** (*int*)

    The maximum byte length for strings allowed to be inserted. Note that multibyte characters (e.g., Unicode characters) may occupy more than one byte each, so ensure the byte length of inserted strings does not exceed the specified limit. Value range: [1, 65,535].

    This is mandatory for a **DataType.VARCHAR** field.

- **element_type** (*[DataType](./Collections-DataType)*)

    The data type of the elements in an `DataType.ARRAY` sub-field. The value must be a scalar type. Available in PyMilvus v3.0.3 or later.

- **element_nullable** (*bool*)

    Whether the scalar leaves of an `DataType.ARRAY` sub-field can be null. Available in PyMilvus v3.0.3 or later.

- **max_capacity** (*int*)

    The maximum number of elements in an `DataType.ARRAY` sub-field. Available in PyMilvus v3.0.3 or later.

- **dim** (*int*)

    The dimension of the vector embeddings. The value should be an integer greater than 1.

- **mmap_enabled** (*bool*)

    Whether Milvus maps the field data into memory instead of fully loading it. For details settings, refer to MMap-enabled Data Storage.

**RETURN TYPE:**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**RETURNS:**

A **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** object contains the fields that have been added to the schema.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import DataType, FieldSchema, StructFieldSchema

schema = StructFieldSchema()

# Add the vector field
schema.add_field(
    field_name="vector_02",
    datatype=DataType.FLOAT_VECTOR,
    dim=768
)

# Add a scalar field to the schema
schema.add_field(
    field_name="scalar_01",
    datatype=DataType.INT32
)
```
