---
title: "AsyncMilvusClient | Python"
slug: /python/python/Client-AsyncMilvusClient
sidebar_label: "AsyncMilvusClient"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"An AsyncMilvusClient instance represents an asynchronous Python client that connects to a specific Zilliz Cloud cluster. It provides the same parameter sets and behaviors as MilvusClient, and the only difference lies in the way you call them. | Python"
type: docx
token: MIKkdpGuuoEaGWx1m7Fcw52inKg
sidebar_position: 3
keywords: 
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - Recommender systems
  - zilliz
  - zilliz cloud
  - cloud
  - AsyncMilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# AsyncMilvusClient

An **AsyncMilvusClient** instance represents an asynchronous Python client that connects to a specific Milvus instance. It provides the same parameter sets and behaviors as **[MilvusClient](./Client-MilvusClient)**, and the only difference lies in the way you call them.

```python
pymilvus.AsyncMilvusClient
```

## Constructor\{#constructor}

Constructs a client for common use cases.

<Admonition type="warning" icon="🚧" title="Warning">

**Deprecated methods.**

- `using_database()` is deprecated and will be removed in PyMilvus 3.1. Use `use_database()` instead.
- `add_collection_function()` is unsupported by Milvus 3.0 and later. Use `add_function_field()` instead.
- `drop_collection_function()` is unsupported by Milvus 3.0 and later. Use `drop_function_field()` instead.

</Admonition>

<Admonition type="info" icon="📘" title="Notes">

- This interface is still in its early stage and may change significantly in future releases. You are advised not to use it in production.

- To call **AsyncMilvusClient**, you need to get an event loop from asyncio to manage request handling. For details, refer to [Tutorial: Use AsyncMilvusClient with asyncio](https://milvus.io/docs/use-async-milvus-client-with-asyncio.md#Tutorial-Use-AsyncMilvusClient-with-asyncio).

</Admonition>

```python
AsyncMilvusClient(
    uri: str,
    user: str,
    password: str,
    db_name: str,
    token: str,
    timeout=None,
    **kwargs
)
```

**PARAMETERS:**

- **uri** (*string*)

    The URI of the Milvus instance. For example:

    ```python
    YOUR_CLUSTER_ENDPOINT
    ```

- **user** (*string*)

    A valid username used to connect to the specified Milvus instance.

    Use this if authentication has been enabled on the target Milvus instance. To enable authentication, refer to [Authenticate User Access](https://milvus.io/docs/authenticate.md).

    This should be used along with **password**.

- **password** (*string*)

    A valid password used to connect to the specified Milvus instance.

    Use this if authentication has been enabled on the target Milvus instance. To enable authentication, refer to [Authenticate User Access](https://milvus.io/docs/authenticate.md).

    This should be used along with **user**.

- **db_name** (*string*)

    The name of the database to which the target Milvus instance belongs.

- **token** (*string*)

    A valid access token to access the specified Milvus instance. 

    This can be used as a recommended alternative to setting **user** and **password** separately.

    When setting this field, notice that:

    A valid token should be a pair of username and password used to access the target cluster, joined by a colon (:). For example, you can set this to `root:Milvus`, which is the default credential of the root user.

    Use this if authentication has been enabled on the target Milvus instance. To enable authentication, refer to [Authenticate User Access](https://milvus.io/docs/authenticate.md).

- **timeout** (*float* | *None*)  

    The timeout duration for this operation. 

    Setting this to **None** indicates that this operation timeouts when any response arrives or any error occurs.

## Example\{#example}

```python
import asyncio
from pymilvus import AsyncMilvusClient

# Get an event loop from asyncio
loop = asyncio.get_event_loop()

# Authentication not enabled, or
client = AsyncMilvusClient("YOUR_CLUSTER_ENDPOINT")

# Authentication enabled with the root user, or
client = AsyncMilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
    db_name="default"
)

# Authentication enabled with a non-root user
client = AsyncMilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="user:password", # replace this with your token
    db_name="default"
)
```

