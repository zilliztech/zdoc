---
title: "describe_replica() | Python"
slug: /python/python/ResourceGroup-describe_replica
sidebar_label: "describe_replica()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此方法返回 Collection 当前已加载的副本信息，包括副本节点和 Segment 的详细信息。 | Python"
type: origin
token: shared-ResourceGroup-describe_replica
displayed_sidebar: pythonSidebar

---

# describe_replica()

此方法返回 Collection 当前已加载的副本信息，包括副本节点和 Segment 的详细信息。

## 请求语法\{#request-syntax}

```python
client.describe_replica(
    collection_name: str,
    timeout: float = None
) -> List[ReplicaInfo]
```

**参数：**

- **collection_name**（*str*）

    **[必需]**

    Collection 的名称。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*List[ReplicaInfo]*

**返回：**

所有副本信息。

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

# Create a collection, insert data, and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
client.create_collection(collection_name="my_collection", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="AUTOINDEX", metric_type="COSINE")
client.create_index(collection_name="my_collection", index_params=index_params)
client.insert(collection_name="my_collection", data=[{"id": 1, "vector": [0.1, 0.2, 0.3]}])
client.load_collection(collection_name="my_collection")

replicas = client.describe_replica(collection_name="my_collection")
for replica in replicas:
    print(replica)
```
