---
title: "alter_role() | Python"
slug: /python/python/Authentication-alter_role
sidebar_label: "alter_role()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation changes the description of an existing role. | Python"
type: docx
token: Nz26dTDqnoSqmhxRRK5cUNVunQd
sidebar_position: 21
keywords: 
  - Deep Learning
  - Knowledge base
  - natural language processing
  - AI chatbots
  - zilliz
  - zilliz cloud
  - cloud
  - alter_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_role()

This operation updates the description of an existing role.

## Request Syntax\{#request-syntax}

```python
client.alter_role(
    role_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**PARAMETERS:**

- **role_name** (*str*)

    **[REQUIRED]**

    The name of the role to alter.

- **description** (*str*)

    **[REQUIRED]**

    The new description of the role.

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

# Create a role
client.create_role(role_name="analytics_reader")

client.alter_role(
    role_name="analytics_reader",
    description="Read-only access for the analytics team",
)
```

## Related methods\{#related-methods}

- [create_role()](./Authentication-create_role)

- [describe_role()](./Authentication-describe_role)

- [drop_role()](./Authentication-drop_role)

- [list_roles()](./Authentication-list_roles)
