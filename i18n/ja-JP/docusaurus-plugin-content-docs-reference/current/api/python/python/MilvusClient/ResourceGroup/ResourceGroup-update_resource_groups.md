---
title: "update_resource_groups() | Python"
slug: /python/python/ResourceGroup-update_resource_groups
sidebar_label: "update_resource_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定したリソースグループの構成を更新します。 | Python"
type: origin
token: shared-ResourceGroup-update_resource_groups
displayed_sidebar: pythonSidebar

---

# update_resource_groups()

この操作は、指定したリソースグループの構成を更新します。

## リクエスト構文\{#request-syntax}

```python
update_resource_groups(
    configs: Dict[str, ResourceGroupConfig],
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **configs** (*Dict[str, [ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)]*)

    リソースグループ名をキーとし、更新後のリソースグループの構成を値とする辞書です。値は **[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)** オブジェクトである必要があります。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。*None* に設定すると、何らかのレスポンスを受信したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合にスローされます。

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

milvus_client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

## create resource group
print("create resource group")
milvus_client.create_resource_group("rg1", config=ResourceGroupConfig(
                requests={"node_num": 1},
                limits={"node_num": 1},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ))

## update resource group
configs = {
            "rg1": ResourceGroupConfig(
                requests={"node_num": 5},
                limits={"node_num": 5},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ),
        }
milvus_client.update_resource_groups(configs)

## describe resource group
print("describe rg1")
result = milvus_client.describe_resource_group("rg1")
print(result)
```
