---
title: "create_resource_group() | Python"
slug: /python/python/ResourceGroup-create_resource_group
sidebar_label: "create_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作はリソースグループを作成します。この操作は、リソースグループが存在するかどうかにかかわらず常に成功します。 | Python"
type: origin
token: shared-ResourceGroup-create_resource_group
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_resource_group()

この操作はリソースグループを作成します。この操作は、リソースグループが存在するかどうかにかかわらず常に成功します。

<Admonition type="info" icon="📘" title="Notes">

Milvus インスタンスには、利用可能なすべてのクエリノードを含むデフォルトのリソースグループが最初から含まれています。

リソース使用率を最適化するには、追加のリソースグループを作成し、デフォルトグループから特定のクエリノードを再割り当てし、新しく構成したこれらのグループにコレクションをロードできます。

このアプローチにより、コレクションに専用のクエリノードが確実に割り当てられ、効率的で分離された検索サービスを実現できます。

リソースグループの詳細については、[Manage Resource Group](https://milvus.io/docs/resource_group.md#Manage-Resource-Groups) を参照してください。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
create_resource_group(
    name: str,
    timeout: Optional[float] = None,
    **kwargs
) -> None
```

**パラメーター：**

- **name** (*str*)

    作成するリソースグループの名前です。

- **config** (*[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)*)

    **[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)** オブジェクトです。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。*None* に設定すると、レスポンスが到着するかエラーが発生したときにタイムアウトすることを示します。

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

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a resource group
client.create_resource_group("rg1", config=ResourceGroupConfig(
    requests={"node_num": 1},
    limits={"node_num": 1},
    transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
    transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
))
```

