---
title: "ResourceGroupConfig | Python"
slug: /python/python/ResourceGroup-ResourceGroupConfig
sidebar_label: "ResourceGroupConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**ResourceGroupConfig** インスタンスは、リソースグループの構成を記述します。リソースグループを作成するときや、その構成を更新するときに、このようなインスタンスを参照できます。 | Python"
type: origin
token: shared-ResourceGroup-ResourceGroupConfig
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# ResourceGroupConfig

**ResourceGroupConfig** インスタンスは、リソースグループの構成を記述します。リソースグループを作成するときや、その構成を更新するときに、このようなインスタンスを参照できます。

```python
class pymilvus.client.types.ResourceGroupConfig
```
 

## コンストラクター\{#constructor}

```python
ResourceGroupConfig(
    requests: ResourceGroupLimit,
    limits: ResourceGroupLimit,
    transfer_from: List[ResourceGroupTransfer],
    transfer_to: List[ResourceGroupTransfer],
    node_filter: Dict
)
```


**パラメーター：**

- **requests** (*ResourceGroupLimit*)

    リソースグループに必要なノード数を定義する **ResourceGroupLimit** インスタンスです。以下のフィールドを提供します。

    - **node_num** (*int*)

        必要なノード数です。

- **limits** (*ResourceGroupLimit*)

    リソースグループに必要なノードの最大数を定義する **ResourceGroupLimit** インスタンスです。以下のフィールドを提供します。

    - **node_num** (*int*)

        必要なノードの最大数です。

- **transfer_from** (*List[ResourceGroupTransfer]*)

    必要な転送の転送元リソースグループを定義する **ResourceGroupTransfer** インスタンスのリストです。**ResourceGroupTransfer** インスタンスは以下のフィールドを提供します。

    - **resource_group** (*str*)

        リソースグループの名前です。

- **transfer_to** (*List[ResourceGroupTransfer]*)

    必要な転送の転送先リソースグループを定義する **ResourceGroupTransfer** インスタンスのリストです。**ResourceGroupTransfer** インスタンスは以下のフィールドを提供します。

    - **resource_group** (*str*)

        リソースグループの名前です。

- **node_filter** (*dict*)

    指定したノードラベルでクエリノードをフィルタリングするためのフィルターです。以下のキーがあります。

    - **node_labels** (*list*)

        `[{ "key": "QUERYNODE_LOCATION", "value": "dc1" }]` のように、キーと値のペアで指定するノードラベルです。

        <Admonition type="info" icon="📘" title="Notes">
        
        Milvus の起動時にクエリノードへラベルを付けるために、環境変数を設定できます。たとえば、`QUERYNODE_LOCATION` ラベルを追加するには、ラベル名の先頭に `MILVUS_SERVER_LABEL_` を付けた名前の環境変数を作成し、`MILVUS_SERVER_LABEL_QUERYNODE_LOCATION=dc1` のようにラベル値を設定する必要があります。

        </Admonition>

**戻り値の型：**

*ResourceGroupConfig*

**戻り値：**

*ResourceGroupConfig* インスタンスです。

## 例\{#example}

```python
from pymilvus.client.constants import DEFAULT_RESOURCE_GROUP
from pymilvus.client.types import ResourceGroupConfig

ResourceGroupConfig(
    requests={"node_num": 1},
    limits={"node_num": 1},
    transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
    transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
)
```

