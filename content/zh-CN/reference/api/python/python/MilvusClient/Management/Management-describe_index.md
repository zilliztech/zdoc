---
title: "describe_index() | Python"
slug: /python/python/Management-describe_index
sidebar_label: "describe_index()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作描述特定索引。 | Python"
type: docx
token: WhsHdyIgyoFlsQxNJt9cFCTxnDe
sidebar_position: 4
keywords: 
  - RAG LLM 架构
  - 私有 LLM
  - 最近邻搜索
  - LLM 评估
  - Zilliz
  - Zilliz Cloud
  - 云
  - describe_index()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_index()

此操作描述特定索引。

## 请求语法\{#request-syntax}

```python
describe_index(
    collection_name: str,
    index_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    现有 Collection 的名称。

    将其设置为不存在的 Collection 会导致 **[MilvusException](./Exceptions-MilvusException)**。

- **index_name** （*str*）

    **[必需]**

    要描述的索引名称。

    将其设置为不存在的索引会导致 **[MilvusException](./Exceptions-MilvusException)**。

- **timeout** （*float* | *None*）  

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：** 

*Dict*

**返回：**

包含指定索引详细信息的字典。

```python
{
    'index_type': 'IVF_FLAT',
    'metric_type': 'IP',
    'nlist': 1024,
    'total_rows': 0,
    'indexed_rows': 0,
    'pending_index_rows': 0,
    'state': 'Finished',
    'field_name': 'my_vector',
    'index_name': 'my_vector'
}
```

**参数：**

- **index_type** （*str*）

    用于构建索引的算法。 

    有关详细信息，请参见 [内存索引](https://milvus.io/docs/index.md)、[磁盘索引](https://milvus.io/docs/disk_index.md) 和 [标量索引](https://milvus.io/docs/scalar_index.md)。

- **metric_type** （*str*）

    用于衡量向量之间相似度的算法。可选值为 **IP**、**L2** 和 **COSINE**。

    仅当指定字段是向量字段时可用。 

- **total_rows** （*int*）

    此索引目标字段中的行数。

- **indexed_rows** （*int*）

    此索引目标字段中已建立索引的行数。

- **pending_index_rows** （*int*）

    指定字段中待建立索引的行数。

- **state** （*str*）

    索引构建过程的状态。

- **field_name** （*str*）

    已创建索引的字段名称。

- **index_name** （*str*）

    已创建的索引名称。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Create schema
schema = MilvusClient.create_schema(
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

# 5. Create a collection
client.create_collection(
    collection_name="customized_setup",
    schema=schema
)

# 6. Create indexes
client.create_index(
    collection_name="customized_setup",
    index_params=index_params
)

# 6. List indexes
client.list_indexes(collection_name="customized_setup")

# ['my_id', 'my_vector']

# 7. Describe the indexes
client.describe_index(
    collection_name="customized_setup",
    index_name="my_vector"
)

# {
#     'nlist': '1024',
#     'index_type': 'IVF_FLAT',
#     'metric_type': 'L2',
#     'field_name': 'my_vector',
#     'index_name': 'my_vector'
# }

client.describe_index(
    collection_name="customized_setup",
    index_name="my_id"    
)

# {
#     'index_type': 'STL_SORT',
#     'field_name': 'my_id', 
#     'index_name': 'my_id'
# }
```

## 相关方法\{#related-methods}

- [add_index()](./Management-add_index)

- [create_index()](./Management-create_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

- [prepare_index_params()](./Management-prepare_index_params)

