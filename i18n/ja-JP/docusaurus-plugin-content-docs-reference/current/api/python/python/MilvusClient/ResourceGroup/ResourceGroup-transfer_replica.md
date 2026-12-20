---
title: "transfer_replica() | Python"
slug: /python/python/ResourceGroup-transfer_replica
sidebar_label: "transfer_replica()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定された数のレプリカを転送元リソースグループから転送先リソースグループに再割り当てします。 | Python"
type: origin
token: shared-ResourceGroup-transfer_replica
displayed_sidebar: pythonSidebar

---

# transfer_replica()

この操作は、指定された数のレプリカを転送元リソースグループから転送先リソースグループに再割り当てします。

## リクエスト構文\{#request-syntax}

```python
transfer_replica(
    source_group: str,
    target_group: str,
    collection_name: str,
    num_replicas: int,
    timeout: Optional[float] = None,
) -> None
```

**パラメーター：**

- **source_group** (*str*)

    **[必須]**

    この操作の転送元リソースグループの名前です。

- **target_group** (*str*)

    **[必須]**

    この操作の転送先リソースグループの名前です。

- **collection_name** (*str*)

    **[必須]**

    レプリカが転送されるコレクションの名前です。

- **num_replicas** (*int*)

    **[必須]**

    転送するレプリカの数です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。これを *None* に設定すると、レスポンスが到着するかエラーが発生したときにタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient
from pymilvus.client.constants import DEFAULT_RESOURCE_GROUP
from pymilvus.client.types import ResourceGroupConfig

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a resource group
client.create_resource_group("rg1", config=ResourceGroupConfig(
    requests={"node_num": 1},
    limits={"node_num": 1},
    transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
    transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
))

# Transfer replica to the new resource group
client.transfer_replica(
    source_group=DEFAULT_RESOURCE_GROUP,
    target_group="rg1",
    collection_name="my_collection",
    num_replicas=1,
)
```
