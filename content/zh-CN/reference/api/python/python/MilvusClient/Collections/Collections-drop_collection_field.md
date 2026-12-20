---
title: "drop_collection_field() | Python"
slug: /python/python/Collections-drop_collection_field
sidebar_label: "drop_collection_field()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会按字段名称或字段 ID 从现有 Collection Schema 中移除字段。 | Python"
type: docx
token: SpmqdHRBjoRKQuxTibQcx0zMnnb
sidebar_position: 27
keywords: 
  - 大语言模型
  - 向量化
  - k 近邻算法
  - ANNS
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_collection_field()

此操作会按字段名称或字段 ID 从现有 Collection Schema 中移除字段。

## 请求语法\{#request-syntax}

```python
drop_collection_field(
    self,
    collection_name: str,
    field_name: str = "",
    field_id: int = 0,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **collection_name** （*str*） -

    目标 Collection 的名称。

- **field_name** （*str*） -

    要移除的字段名称。按字段名称标识字段时，请提供此参数。

- **field_id** （*int*） -

    要移除的字段 ID。如果工作流按字段 ID 跟踪 Schema，请使用此参数。

- **timeout** （*Optional[float]*） -

    此操作的超时时间，单位为秒。

- **kwargs** （*dict*） -

    传递给底层 RPC 的其他请求选项。

**返回类型：**

*NoneType*

**返回：**

此操作不返回数据。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当 Collection 不存在、无法解析该字段或请求失败时抛出。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection that contains the field to drop
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="legacy_score", datatype=DataType.FLOAT)
client.create_collection(collection_name="products", schema=schema)

client.drop_collection_field(
    collection_name="products",
    field_name="legacy_score",
)
```
