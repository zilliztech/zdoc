---
title: "describe_replica() | Python"
slug: /python/python/ResourceGroup-describe_replica
sidebar_label: "describe_replica()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "このメソッドは、レプリカノードとセグメントの詳細を含む、コレクションの現在ロードされているレプリカ情報を返します。 | Python"
type: origin
token: shared-ResourceGroup-describe_replica
displayed_sidebar: pythonSidebar

---

# describe_replica()

このメソッドは、レプリカノードとセグメントの詳細を含む、コレクションの現在ロードされているレプリカ情報を返します。

## リクエスト構文\{#request-syntax}

```python
client.describe_replica(
    collection_name: str,
    timeout: float = None
) -> List[ReplicaInfo]
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかの応答を受信したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*List[ReplicaInfo]*

**戻り値：**

すべてのレプリカ情報です。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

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
