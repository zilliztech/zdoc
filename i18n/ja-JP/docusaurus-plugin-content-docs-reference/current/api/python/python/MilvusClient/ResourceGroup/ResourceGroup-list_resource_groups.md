---
title: "list_resource_groups() | Python"
slug: /python/python/ResourceGroup-list_resource_groups
sidebar_label: "list_resource_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、利用可能なすべてのリソースグループを一覧表示します。 | Python"
type: origin
token: shared-ResourceGroup-list_resource_groups
displayed_sidebar: pythonSidebar

---

# list_resource_groups()

この操作は、利用可能なすべてのリソースグループを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_resource_groups(
    timeout: Optional[float] = None
) -> List[str]
```

**パラメーター：**

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。*None* に設定すると、応答が到着するかエラーが発生した時点でタイムアウトすることを示します。

**戻り値の型：**

*List*

**戻り値：**

リソースグループ名のリストです。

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

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

## create resource group
print("create resource group")
client.create_resource_group("rg1", config=ResourceGroupConfig(
                requests={"node_num": 1},
                limits={"node_num": 1},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ))

## list resource group
print("list resource group")
result = client.list_resource_groups()
print(result)
```
