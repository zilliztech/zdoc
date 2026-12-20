---
title: "describe_user() | Python"
slug: /python/python/Authentication-describe_user
sidebar_label: "describe_user()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation describes a specific user. | Python"
type: docx
token: M1KhdfoEDokSUIxwB8fcKBeMn2b
sidebar_position: 6
keywords: 
  - what is milvus
  - milvus database
  - milvus lite
  - milvus benchmark
  - zilliz
  - zilliz cloud
  - cloud
  - describe_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_user()

This operation describes a specific user.

## Request Syntax\{#request-syntax}

```python
describe_user(
    user_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**PARAMETERS:**

- **user_name** (*str*)

    **[REQUIRED]**

    The name of the user to describe.

- **timeout** (*float* | *None*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

**RETURN TYPE:**

*dict*

**RETURNS:**

A dictionary containing detailed information about the specified users.

```python
# {
#       'user_name': str, 
#       'roles': tuple
# }
```

- **user_name** (*str*)

    The name of the specified users.

- **roles** (*tuple*)

    The roles granted to the specified user.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    This exception will be raised when any error occurs during this operation.

- **BaseException**

    This exception will be raised when this operation fails.

## Example\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 4. Grant the role to the user
client.grant_role(user_name="user_1", role_name="read_only")

# 5. Describe the user
client.describe_user(user_name="user_1")

# {'user_name': 'user_1', 'roles': ('read_only',)}
```

## Related methods\{#related-methods}

- [create_user()](./Authentication-create_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)

- [update_password()](./Authentication-update_password)

