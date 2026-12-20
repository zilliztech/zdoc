---
title: "describe_resource_group() | Python"
slug: /python/python/ResourceGroup-describe_resource_group
sidebar_label: "describe_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定されたリソースグループの詳細情報を一覧表示します。 | Python"
type: origin
token: shared-ResourceGroup-describe_resource_group
displayed_sidebar: pythonSidebar

---

# describe_resource_group()

この操作は、指定されたリソースグループの詳細情報を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
describe_resource_group(
    name: str,
    timeout: Optional[float] = None
) -> ResourceGroupInfo
```

**パラメーター：**

- **name** (*str*)

    詳細を表示するリソースグループの名前です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。これを *None* に設定すると、レスポンスが到着するかエラーが発生したときにタイムアウトすることを示します。

**戻り値の型：**

*ResourceGroupInfo*

**戻り値：**

指定されたリソースグループの詳細情報を含む **ResourceGroupInfo** オブジェクトです。

```python
ResourceGroupInfo:
<name:rg1>, # resource group name
<capacity:1>, # resource group capacity
<num_available_node:1>, # resource group node num
<num_loaded_replica:{'hello_milvus': 1}>, # collection loaded replica num in resource group
<num_outgoing_node:{}>, # node num which still in use by replica in other resource group
<num_incoming_node:{}>, # node num which is in use by replica but belong to other resource group 
<config:requests { # resource group config
  node_num: 1
}
limits {
  node_num: 1
}
transfer_from {
  resource_group: "__default_resource_group"
}
transfer_to {
  resource_group: "__default_resource_group"
}
>,
<nodes:[NodeInfo: # node detailed info
<node_id: 1>,
<address:ip:port>,
<hostname: hostname>]>
```

**パラメーター：**

- **name** (*str*)

    指定されたリソースグループの名前です。

- **capacity** (*number*)

    このリソースグループに転送されたクエリノードの数です。

- **num_available_replica** (*Object*)

    コレクション名をキー、各コレクションのレプリカ数を値として、利用可能なレプリカの数に関するコレクション固有の統計情報を含むオブジェクトです。

- **num_outgoing_node**: (*Object*)

    コレクション名をキー、各コレクションのアウトゴーイングノード数を値として、このリソースグループにロードされたレプリカがアクセスするアウトゴーイングノードの数に関するコレクション固有の統計情報を含むオブジェクトです。

- **num_incoming_node**: (*Object*)

    コレクション名をキー、各コレクションのインカミングノード数を値として、このリソースグループにロードされたレプリカがアクセスするインカミングノードの数に関するコレクション固有の統計情報を含むオブジェクトです。

- **config** (*[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)*)

    [ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig) インスタンスにおける、指定されたリソースグループの設定です。

**例外：**

- `MilvusException`

    この操作中にエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import (
    MilvusClient,
    DataType,
)
from pymilvus.client.constants import DEFAULT_RESOURCE_GROUP

from pymilvus.client.types import (
    ResourceGroupConfig,
)

collection_name = "hello_milvus"
client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

## create resource group
print("create resource group")
client.create_resource_group("rg1", config=ResourceGroupConfig(
                requests={"node_num": 1},
                limits={"node_num": 1},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ))

## describe resource group
print("describe rg1")
result = client.describe_resource_group("rg1")
print(result)
```
