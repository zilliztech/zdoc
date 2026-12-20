---
title: "create_field_schema() | Python"
slug: /python/python/Collections-create_field_schema
sidebar_label: "create_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation creates a field schema. It wraps FieldSchema. | Python"
type: origin
token: shared-Collections-create_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_field_schema()

This operation creates a field schema. It wraps [FieldSchema](./FieldSchema-FieldSchema).

## Request Syntax\{#request-syntax}

```python
MilvusClient.create_field_schema(
    name: str,
    data_type: DataType,
    desc: str = "",
    **kwargs
) -> FieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

This is a class method. You should call this method like this: `MilvusClient.create_field_schema()`.

</Admonition>

**PARAMETERS:**

- **name** (*str*)

    **[REQUIRED]**

    The name of the field.

- **data_type** (*[DataType](./Collections-DataType)*)

    **[REQUIRED]**

    The data type of the field.

- **desc** (*str*)

    The description of the field.

- **kwargs** (*dict*)

    Additional keyword arguments forwarded to the underlying `FieldSchema`, such as **is_primary** for the primary key, **auto_id** for automatic ID generation, **dim** for vector fields, and **max_length** for VARCHAR fields.

**RETURN TYPE:**

*[FieldSchema](./FieldSchema-FieldSchema)*

**RETURNS:**

The created field schema.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient, DataType

field = MilvusClient.create_field_schema(
    name="id",
    data_type=DataType.INT64,
    is_primary=True,
)
```
