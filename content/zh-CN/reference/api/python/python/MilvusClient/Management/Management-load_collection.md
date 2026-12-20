---
title: "load_collection() | Python"
slug: /python/python/Management-load_collection
sidebar_label: "load_collection()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作会将特定 Collection 的数据加载到内存中。 | Python"
type: docx
token: YtiQdxTYzoCaYDxEMZcc8TEenQb
sidebar_position: 10
keywords: 
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Zilliz
  - Zilliz Cloud
  - 云
  - load_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# load_collection()

此操作会将特定 Collection 的数据加载到内存中。

## 请求语法\{#request-syntax}

```python
load_collection(
    collection_name: str, 
    replica_number: int,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    Collection 的名称。

- **replica_number** （*int*）

    加载 Collection 时在查询节点上创建的副本数。

    - 对于 Milvus Standalone 部署，该值最大应为 1。

    - 对于 Milvus 集群部署，该值最大不应超过 Milvus 配置中的 `queryNode.replicas`。有关如何更改 Milvus 配置的详细信息，请参见我们的配置指南。

    <Admonition type="info" icon="📘" title="Notes">
    
    内存副本是同一 Segment 在多个查询节点上的副本。如果一个查询节点发生故障，或在另一个请求到达时正忙于当前的搜索请求，系统可以将新请求发送到拥有同一 Segment 副本的空闲查询节点。
    
    有关详细信息，请参见 [内存副本](https://milvus.io/docs/replica.md#In-Memory-Replica)。

    </Admonition>

- **resource_groups** （*str[]*）

    此操作的目标资源组。

- **load_fields** （*str[]*）

    要加载的字段名称。

    如果未指定此参数，Milvus 会将所有向量字段索引以及所有标量字段数据加载到内存中。设置此参数后，Milvus 会将指定字段的数据加载到内存中，从而减少内存占用并提高搜索性能。

- **skip_load_dynamic_field** （*bool*）

    将其设置为 true 会使 Milvus 跳过加载动态字段，使该字段无法用于过滤条件以及搜索和查询的输出字段。

- **priority** （*string*）

    当前 Collection 的加载优先级。该值可能会影响加载过程中的 CPU 使用率。可选值为 `low` 和 `high`。

- **warmup** （*string*）

    加载预热模式。值 `sync` 会使服务器在加载后预热磁盘上的数据。在 PyMilvus v3.0.3 或更高版本中可用。

- **timeout** （*float* | *None*）

    此操作的超时时间。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Create schema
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

# 3. Create a collection
client.create_collection(
    collection_name="customized_setup",
    schema=schema
)

# 4. Prepare index parameters
index_params = client.prepare_index_params()

# 5. Add indexes
index_params.add_index(
    field_name="my_id",
    index_type="STL_SORT"
)

index_params.add_index(
    field_name="my_vector", 
    index_type="IVF_FLAT",
    metric_type="L2",
    params={"nlist": 1024}
)

# 6. Create indexes
client.create_index(
    collection_name="customized_setup",
    index_params=index_params
)

# 7. Load indexes
client.load_collection(
    collection_name="customized_setup",
    replica_number=1
)
```

## 相关方法\{#related-methods}

- [get_load_state()](./Management-get_load_state)

- [refresh_load()](./Management-refresh_load)

- [release_collection()](./Management-release_collection)
