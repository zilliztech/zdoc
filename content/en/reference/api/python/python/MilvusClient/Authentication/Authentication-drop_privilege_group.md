---
title: "drop_privilege_group() | Python"
slug: /python/python/Authentication-drop_privilege_group
sidebar_label: "drop_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation drops the specified privilege group. | Python"
type: origin
token: shared-Authentication-drop_privilege_group
displayed_sidebar: pythonSidebar

---

# drop_privilege_group()

This operation drops the specified privilege group.

## Request Syntax\{#request-syntax}

```python
drop_privilege_group(
    self,
    group_name: str,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **group_name** (*str*)

    The name of the target privilege group.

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
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.drop_privilege_group(
    group_name="my_privilege_group"
)
```

