---
title: "add_index() | Python"
slug: /python/python/Management-add_index
sidebar_label: "add_index()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会为 Collection 中的特定字段添加索引参数。 | Python"
type: docx
token: SM7ld0ZsEoYLqaxVMZxcSH82n9f
sidebar_position: 1
keywords: 
  - 图像相似度搜索
  - 上下文窗口
  - 自然语言搜索
  - 相似度搜索
  - zilliz
  - zilliz cloud
  - 云
  - add_index()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_index()

此操作会为 Collection 中的特定字段添加索引参数。

## 请求语法\{#request-syntax}

```python
IndexParams.add_index(
    field_name: str,
    index_type: str,
    index_name: str,
    metric_type: str,
    params: dict
) -> None
```

**参数：**

- **field_name** （*str*）

    用于构建索引的字段名称。

- **index_name** （*str*）

    应用此对象后生成的索引文件名称。

- **index_type** （*str*）

    用于组织特定字段中数据的算法名称。有关适用的算法，请参见 [内存索引](https://milvus.io/docs/index.md) 和 [磁盘索引](https://milvus.io/docs/disk_index.md)。

- **metric_type** （*str*）

    用于衡量向量之间相似度的算法。可选值：`IP`、`L2`、`COSINE`、`HAMMING`、`JACCARD` 和 `BM25`（仅用于全文搜索）。有关更多信息，请参见 [度量类型](https://milvus.io/docs/metric.md)。

    仅当指定字段是向量字段时可用。

- **params** （*dict*）

    指定索引类型的微调参数。有关可能的键和值范围的详细信息，请参见 [内存索引](https://milvus.io/docs/index.md)。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

# 1. Create a client
client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# 2. Create schema
schema = client.create_schema(
    auto_id=False,
    enable_dynamic_field=False,
)

# 2. Add fields to schema
schema.add_field(field_name="my_id", datatype=DataType.INT64, is_primary=True)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'my_id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }
#     ]
# }

schema.add_field(field_name="my_vector", datatype=DataType.FLOAT_VECTOR, dim=5)

# {
#     'auto_id': False, 
#     'description': '', 
#     'fields': [
#         {
#             'name': 'my_id', 
#             'description': '', 
#             'type': <DataType.INT64: 5>, 
#             'is_primary': True, 
#             'auto_id': False
#         }, 
#         {
#             'name': 'my_vector', 
#             'description': '', 
#             'type': <DataType.FLOAT_VECTOR: 101>, 
#             'params': {
#                 'dim': 5
#             }
#         }        
#     ]
# }

# 3. Create index parameters
index_params = client.prepare_index_params()

# 4. Add indexes
# - For a scalar field
index_params.add_index(
    field_name="my_id",
    index_type="STL_SORT"
)

# - For a vector field
index_params.add_index(
    field_name="my_vector", 
    index_type="IVF_FLAT",
    metric_type="L2",
    params={"nlist": 1024}
)
```

## 相关方法\{#related-methods}

- [create_index()](./Management-create_index)

- [describe_index()](./Management-describe_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

- [prepare_index_params()](./Management-prepare_index_params)

