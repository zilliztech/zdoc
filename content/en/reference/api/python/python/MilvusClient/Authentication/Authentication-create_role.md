---
title: "create_role() | Python"
slug: /python/python/Authentication-create_role
sidebar_label: "create_role()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation creates a role for role-based access control. | Python"
type: docx
token: HRqudGOOnokInhxczclcADBDn8g
sidebar_position: 3
keywords: 
  - what is milvus
  - milvus database
  - milvus lite
  - milvus benchmark
  - zilliz
  - zilliz cloud
  - cloud
  - create_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_role()

This operation creates a role for role-based access control.

## Request Syntax\{#request-syntax}

```python
create_role(
    role_name: str,
    timeout: Optional[float] = None,
    description: str = ""
) -> None
```

**PARAMETERS:**

- **role_name** (*str*)

    **[REQUIRED]**

    The name of the role to create.

- **timeout** (*float*)

    The timeout duration for this operation.

- **description** (*str*)

    The description of the role to create. Defaults to an empty string.

**RETURN TYPE:**

*None*

**RETURNS:**

This operation returns no value.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

- **ParamError**

    This exception will be raised when a parameter value is invalid.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.create_role(role_name="analytics_reader")
```
