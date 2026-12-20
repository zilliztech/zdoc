---
title: "drop_alias() | Python"
slug: /python/python/Collections-drop_alias
sidebar_label: "drop_alias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会删除指定的 Collection 别名。 | Python"
type: docx
token: FpWXdmIuforYz9xUCsqclyCXnLe
sidebar_position: 10
keywords: 
  - 自然语言搜索
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_alias()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_alias()

此操作会删除指定的 Collection 别名。

## 请求语法\{#request-syntax}

```python
drop_alias(
    alias: str,
    timeout: float | None
) -> None
```

**参数：**

- **alias** （*str*）

    **[必需]**

    Collection 的别名。

    在执行此操作之前，请确保该别名存在。否则，将会发生异常。

- **timeout** （*float* | *None*）  

    此操作的超时时长。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常，尤其是当您将 `alias` 设置为不存在的别名时。

- **BaseException**

    当此操作失败时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection
client.create_collection(collection_name="test_collection", dimension=5)

# 3. Create an alias for the collection
client.create_alias(collection_name="test_collection", alias="test")

# 4. Drop the alias
client.drop_alias(alias="test")
```

## 相关方法\{#related-methods}

- [alter_alias()](./Collections-alter_alias)

- [create_alias()](./Collections-create_alias)

- [describe_alias()](./Collections-describe_alias)

- [list_aliases()](./Collections-list_aliases)
