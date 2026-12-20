---
title: "MilvusClient | Python"
slug: /python/python/Client-MilvusClient
sidebar_label: "MilvusClient"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "MilvusClient 实例表示一个连接到特定 Zilliz Cloud 集群的 Python 客户端。 | Python"
type: docx
token: SojTdgw1joOuA8xMzb5cMUFYnce
sidebar_position: 2
keywords: 
  - 词法搜索
  - 最近邻搜索
  - 智能体 RAG
  - RAG LLM 架构
  - Zilliz
  - Zilliz Cloud
  - 云
  - MilvusClient
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClient

**MilvusClient** 实例表示一个连接到特定 Milvus 实例的 Python 客户端。

```python
pymilvus.MilvusClient
```

## 构造函数\{#constructor}

构造一个用于常见用例的客户端。

<Admonition type="info" icon="📘" title="Notes">

此客户端可作为当前一组 API 的易于使用的替代方案，这些 API 用于处理 Milvus 中的创建、读取、更新和删除（CRUD）操作。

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

**参数：**

- **uri** （*string*）

    Milvus 实例的 URI。例如：

    ```python
    YOUR_CLUSTER_ENDPOINT
    ```

- **user** （*string*）

    用于连接指定 Milvus 实例的有效用户名。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **password** 一起使用。

- **password** （*string*）

    用于连接指定 Milvus 实例的有效密码。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

    此参数应与 **user** 一起使用。

- **db_name** （*string*）

    目标 Milvus 实例所属的 Database 名称。

- **token** （*string*）

    用于访问指定 Milvus 实例的有效访问令牌。

    这可以作为分别设置 **user** 和 **password** 的推荐替代方案。

    设置此字段时，请注意：

    有效令牌应为用于访问目标集群的用户名和密码组合，两者以冒号（:）连接。例如，您可以将其设置为 `root:Milvus`，这是 root 用户的默认凭据。

    如果目标 Milvus 实例已启用身份验证，请使用此参数。要启用身份验证，请参见 [用户访问认证](https://milvus.io/docs/authenticate.md)。

- **timeout** （*float* | *None*）  

    此操作的超时时长。

    将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

## 示例\{#example}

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

