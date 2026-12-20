---
title: "MilvusClient | Python"
slug: /python/python/Client-MilvusClient
sidebar_label: "MilvusClient"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"A MilvusClient instance represents a Python client that connects to a specific Zilliz Cloud cluster. | Python"
type: docx
token: SojTdgw1joOuA8xMzb5cMUFYnce
sidebar_position: 2
keywords: 
  - lexical search
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - zilliz
  - zilliz cloud
  - cloud
  - MilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClient

A **MilvusClient** instance represents a Python client that connects to a specific Milvus instance.

```python
pymilvus.MilvusClient
```

## Constructor\{#constructor}

Constructs a client for common use cases.

<Admonition type="info" icon="📘" title="Notes">

This client serves as an easy-to-use alternative for the current set of APIs that handles Create, Read, Update, and Delete (CRUD) operations in Milvus.

</Admonition>

```python
MilvusClient(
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
from pymilvus import MilvusClient

# Authentication not enabled
client = MilvusClient("YOUR_CLUSTER_ENDPOINT")

# Authentication enabled with the root user
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
    db_name="default"
)

# Authentication enabled with a non-root user
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="user:password", # replace this with your token
    db_name="default"
)
```

