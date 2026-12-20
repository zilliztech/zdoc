---
title: "create_struct_field_schema() | Python"
slug: /python/python/Collections-create_struct_field_schema
sidebar_label: "create_struct_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation creates a struct field schema. | Python"
type: origin
token: shared-Collections-create_struct_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_struct_field_schema()

This operation creates a struct field schema.

## Request Syntax\{#request-syntax}

```python
MilvusClient.create_struct_field_schema(**kwargs) -> StructFieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

This is a class method. You should call this method like this: `MilvusClient.create_struct_field_schema()`.

</Admonition>

**PARAMETERS:**

- **nullable** (*bool*)

    Whether null values are allowed for the struct field. The value defaults to **False**.

- **description** (*str*)

    The description of the struct field. The value defaults to an empty string.

**RETURN TYPE:**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**RETURNS:**

The created struct field schema.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient

struct_schema = MilvusClient.create_struct_field_schema()
```
