---
title: "update_user() | Python"
slug: /python/python/Authentication-update_user
sidebar_label: "update_user()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation updates the description of an existing user. | Python"
type: docx
token: ScbQdPbi5obs0ex85uucaO2Mnzd
sidebar_position: 23
keywords: 
  - Sparse vector
  - Vector Dimension
  - ANN Search
  - What are vector embeddings
  - zilliz
  - zilliz cloud
  - cloud
  - update_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# update_user()

This operation updates the description of an existing user.

## Request Syntax\{#request-syntax}

```python
client.update_user(
    user_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**PARAMETERS:**

- **user_name** (*str*)

    **[REQUIRED]**

    The name of an existing user.

- **description** (*str*)

    **[REQUIRED]**

    The new description of the user.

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

# Create a user
client.create_user(
    user_name="user_1",
    password="password"
)

client.update_user(
    user_name="user_1",
    description="Data engineer with full access",
)
```

## Related methods\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)
