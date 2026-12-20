---
title: "AsyncMilvusClient | Python"
slug: /python/python/Client-AsyncMilvusClient
sidebar_label: "AsyncMilvusClient"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "AsyncMilvusClient 实例表示一个连接到特定 Zilliz Cloud 集群的异步 Python 客户端。它提供与 MilvusClient 相同的参数集和行为，唯一区别在于调用它们的方式。 | Python"
type: docx
token: MIKkdpGuuoEaGWx1m7Fcw52inKg
sidebar_position: 3
keywords: 
  - 语义搜索
  - 异常检测
  - sentence transformers
  - 推荐系统
  - Zilliz
  - Zilliz Cloud
  - 云
  - AsyncMilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# AsyncMilvusClient

**AsyncMilvusClient** 实例表示一个连接到特定 Milvus 实例的异步 Python 客户端。它提供与 **[MilvusClient](./Client-MilvusClient)** 相同的参数集和行为，唯一区别在于调用它们的方式。

```python
pymilvus.AsyncMilvusClient
```

## 构造函数\{#constructor}

构造一个用于常见用例的客户端。

<Admonition type="warning" icon="🚧" title="Warning">

**已弃用的方法。**

- `using_database()` 已弃用，将在 PyMilvus 3.1 中移除。请改用 `use_database()`。
- Milvus 3.0 及更高版本不支持 `add_collection_function()`。请改用 `add_function_field()`。
- Milvus 3.0 及更高版本不支持 `drop_collection_function()`。请改用 `drop_function_field()`。

</Admonition>

<Admonition type="info" icon="📘" title="Notes">

- 此接口仍处于早期阶段，未来版本可能会发生重大变化。建议不要在生产环境中使用。

- 要调用 **AsyncMilvusClient**，您需要从 asyncio 获取事件循环，以管理请求处理。有关详细信息，请参见 [教程：在 asyncio 中使用 AsyncMilvusClient](https://milvus.io/docs/use-async-milvus-client-with-asyncio.md#Tutorial-Use-AsyncMilvusClient-with-asyncio)。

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

**参数：**

- **uri**（*string*）

    Milvus 实例的 URI。例如：

    ```python
    YOUR_CLUSTER_ENDPOINT
    ```

- **user**（*string*）

    用于连接指定 Milvus 实例的有效用户名。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **password** 一起使用。

- **password**（*string*）

    用于连接指定 Milvus 实例的有效密码。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **user** 一起使用。

- **db_name**（*string*）

    目标 Milvus 实例所属的 Database 名称。

- **token**（*string*）

    用于访问指定 Milvus 实例的有效访问令牌。 

    这可以作为分别设置 **user** 和 **password** 的推荐替代方案。

    设置此字段时，请注意：

    有效令牌应为用于访问目标集群的用户名和密码组合，两者以冒号（:）连接。例如，您可以将其设置为 `root:Milvus`，这是 root 用户的默认凭据。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

- **timeout**（*float* | *None*）  

    此操作的超时持续时间。 

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

## 示例\{#example}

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

