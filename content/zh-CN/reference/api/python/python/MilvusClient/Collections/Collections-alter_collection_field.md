---
title: "alter_collection_field() | Python"
slug: /python/python/Collections-alter_collection_field
sidebar_label: "alter_collection_field()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会修改指定 Collection 的字段参数。 | Python"
type: docx
token: JdR3dVpCaoq6s2xSFmsc0e13nnh
sidebar_position: 2
keywords: 
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - alter_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# alter_collection_field()

此操作会修改指定 Collection 的字段参数。

<Admonition type="info" icon="📘" title="Notes">

这不适用于外部 Collection。

</Admonition>

## 请求语法\{#request-syntax}

```python
alter_collection_field(
    collection_name: str, 
    field_name: str, 
    field_params: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **collection_name** （*str*）

    目标 Collection 的名称。

- **field_name** （*str*）

    目标字段的名称。

- **field_params** （*dict*）

    要修改的字段参数。未提及的属性保持不变。可用参数因字段类型而异。

    - **mmap_enabled** （*bool*）

        Milvus 是否将字段数据映射到内存中，而不是将其完全加载。有关详细信息，请参见 MMap-enabled Data Storage。

- **timeout** （*Optional[float]*）

    此操作的超时时间。

    将其设置为 None 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    在此操作期间发生任何错误时，将引发此异常，尤其是在指定的别名不存在时。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a collection with a VARCHAR field
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="my_varchar", datatype=DataType.VARCHAR, max_length=1000)
schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)
client.create_collection(collection_name="my_collection", schema=schema)

# 3. Alter the field parameters
field_params = {"max_length": 1500}

client.alter_collection_field(
    collection_name="my_collection", 
    field_name="my_varchar",
    field_params=field_params
)
```

