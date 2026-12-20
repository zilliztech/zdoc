---
title: "list_rls_principals() | Python"
slug: /python/python/Authentication-list_rls_principals
sidebar_label: "list_rls_principals()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists the application principal names that have stored row-level security (RLS) tags in the specified collection. | Python"
type: origin
token: shared-Authentication-list_rls_principals
displayed_sidebar: pythonSidebar

---

# list_rls_principals()

Lists the application principal names that have stored row-level security (RLS) tags in the specified collection.

## Request Syntax\{#request-syntax}

```python
list_rls_principals(
    collection_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
) -> List[str]
```

**PARAMETERS:**

- **collection_name** (*str*)
**[REQUIRED]**
The name of the collection on which the tags are stored.

- **db_name** (*str* | *None*)
Default: `None`
The name of the database that hosts the target collection. When omitted, the client's current database is used.

- **timeout** (*Optional[float]*)
Default: `None`
The maximum time, in seconds, to wait for the RPC to complete.

- **kwargs** (*Any*)
The additional request context options.

**RETURN TYPE:**

*list*

**RETURNS:**

A list of application principal names that have stored tags in the specified collection.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**
Raised when the server rejects the request or the RPC fails. Inspect the server error message for exact failure details.

## Example\{#example}

Demonstrates principal listing.

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

res = client.list_rls_principals(
    collection_name="my_collection",
)
print(res)
```
