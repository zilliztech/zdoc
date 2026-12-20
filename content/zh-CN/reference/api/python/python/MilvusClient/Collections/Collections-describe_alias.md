---
title: "describe_alias() | Python"
slug: /python/python/Collections-describe_alias
sidebar_label: "describe_alias()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会显示别名的详细信息。 | Python"
type: docx
token: HN7nddgueo3scIxmPXAcpjkFnDf
sidebar_position: 8
keywords: 
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - describe_alias()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_alias()

此操作会显示别名的详细信息。

## 请求语法\{#request-syntax}

```python
describe_alias(
    alias: str,
    timeout: Optional[float] = None
) -> dict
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

*Dict*

**返回：**

包含别名详细信息的字典。

```python
{
    'alias': 'string',
    'collection_name': 'string',
    'db_name': 'default'
}
```

**参数：**

- **alias** （*str*）

    指定的别名。

- **collection_name** （*str*）

    绑定的 Collection 名称。

- **db_name** （*str*）

    绑定的 Collection 所属的 Database。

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

# 4. Describe the alias
client.describe_alias(alias="test")

# {
#     'alias': 'test', 
#     'collection_name': 'test_collection', 
#     'db_name': 'default'
# }
```

## 相关方法\{#related-methods}

- [alter_alias()](./Collections-alter_alias)

- [create_alias()](./Collections-create_alias)

- [drop_alias()](./Collections-drop_alias)

- [list_aliases()](./Collections-list_aliases)

