---
title: "DataType | Python"
slug: /python/python/Collections-DataType
sidebar_label: "DataType"
beta: false
added_since: Inherit
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "这是一个提供以下常量的枚举。 | Python"
type: docx
token: MKrAdumLvohQfDxgpMwcEB8dnqb
sidebar_position: 7
keywords: 
  - 检索增强生成
  - 大语言模型
  - 向量化
  - k 近邻算法
  - zilliz
  - zilliz cloud
  - 云
  - DataType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# DataType

这是一个提供以下常量的枚举。

```python
class DataType(IntEnum):
    BOOL = 1
    INT8 = 2
    INT16 = 3
    INT32 = 4
    INT64 = 5
    FLOAT = 10
    DOUBLE = 11
    VARCHAR = 21
    TEXT = 25
    ARRAY = 22
    JSON = 23
    GEOMETRY = 24
    TIMESTAMPTZ = 26
    STRUCT = 201
    BINARY_VECTOR = 100
    FLOAT_VECTOR = 101
    FLOAT16_VECTOR = 102
    BFLOAT16_VECTOR = 103
    INT8_VECTOR = 105
    SPARSE_FLOAT_VECTOR = 104
```

**常量：**

- **BOOL**（1）

    将数据类型设置为 **Boolean**。

- **INT8**（2）

    将数据类型设置为 **Int8**。

- **INT16**（3）

    将数据类型设置为 **Int16**。

- **INT32**（4）

    将数据类型设置为 **Int32**。

- **INT64**（5）

    将数据类型设置为 **Int64**。

- **FLOAT**（10）

    将数据类型设置为 **Float**。

- **DOUBLE**（11）

    将数据类型设置为 **Double**。

- **VARCHAR**（21）

    将数据类型设置为 **Varchar**。

- **TEXT**（25）

    将数据类型设置为 **TEXT**。使用此标量类型存储文档、段落、工单或日志等长文本内容。与 **VARCHAR** 不同，TEXT 不需要 `max_length`。

- **ARRAY**（22）

    将数据类型设置为 **Array**。

- **JSON**（23）

    将数据类型设置为 **JSON**。

- **GEOMETRY**（24）

    将数据类型设置为 **Geometry**。

- **TIMESTAMPTZ**（26）

    将数据类型设置为 **TIMESTAMPTZ**。

- **STRUCT**（201）

    将 Array 字段中元素的数据类型设置为 **Struct**。

- **BINARY_VECTOR**（100）

    将数据类型设置为 **Binary Vector**。

- **FLOAT_VECTOR**（101）

    将数据类型设置为 **Float Vector**。

- **FLOAT16_VECTOR**（102）

    将数据类型设置为 **Float16 Vector**。

- **BFLOAT16_VECTOR**（103）

    将数据类型设置为 **BFloat16 Vector**。

- **INT8_VECTOR**（105）

    将数据类型设置为 **Int8 Vector**。此数据类型专为量化深度学习模型（例如 ResNet 和 EfficientNet）设计，可在精度损失极小的情况下减小模型大小并加快推理速度。

- **SPARSE_FLOAT_VECTOR**（104）

    将数据类型设置为 **Sparse Vector**。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Set up a schema using DataType constants
schema = client.create_schema(auto_id=False, enable_dynamic_field=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="title", datatype=DataType.VARCHAR, max_length=512)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=5)

client.create_collection(
    collection_name="my_collection",
    schema=schema,
)
```
