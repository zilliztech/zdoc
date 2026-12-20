---
title: "drop_resource_group() | Python"
slug: /python/python/ResourceGroup-drop_resource_group
sidebar_label: "drop_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定したリソースグループを削除します。 | Python"
type: origin
token: shared-ResourceGroup-drop_resource_group
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_resource_group()

この操作は、指定したリソースグループを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_resource_group(
    name: str,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **name** (*str*)

    削除するリソースグループの名前です。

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

<Admonition type="info" icon="📘" title="Notes">

リソースグループを削除する前に、その設定内の必要ノード数と最大必要ノード数が 0 であることを確認してください。

この変更を行うには、[update_resource_groups()](./ResourceGroup-update_resource_groups) を使用できます。

</Admonition>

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

## drop resource group
print("drop resource group")
# create resource group
configs = {
            "rg1": ResourceGroupConfig(
                requests={"node_num": 0},
                limits={"node_num": 0},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ),
        }
client.update_resource_groups(configs)
client.drop_resource_group("rg1")
```
