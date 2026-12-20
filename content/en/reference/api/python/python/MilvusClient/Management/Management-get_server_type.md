---
title: "get_server_type() | Python"
slug: /python/python/Management-get_server_type
sidebar_label: "get_server_type()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "This operation returns the type of the connected Milvus server. | Python"
type: origin
token: shared-Management-get_server_type
displayed_sidebar: pythonSidebar

---

# get_server_type()

This operation returns the type of the connected Milvus server.

## Request Syntax\{#request-syntax}

```python
client.get_server_type() -> str
```

**RETURN TYPE:**

*str*

**RETURNS:**

The server type, for example `"milvus"` or `"zilliz"`.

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

server_type = client.get_server_type()
print(server_type)
```
