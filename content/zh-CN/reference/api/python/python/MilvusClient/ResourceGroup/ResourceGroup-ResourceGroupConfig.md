---
title: "ResourceGroupConfig | Python"
slug: /python/python/ResourceGroup-ResourceGroupConfig
sidebar_label: "ResourceGroupConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**ResourceGroupConfig** 实例描述资源组的配置。您可以在创建资源组或更新其配置时引用此类实例。 | Python"
type: origin
token: shared-ResourceGroup-ResourceGroupConfig
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# ResourceGroupConfig

**ResourceGroupConfig** 实例描述资源组的配置。您可以在创建资源组或更新其配置时引用此类实例。

```python
class pymilvus.client.types.ResourceGroupConfig
```

## 构造函数\{#constructor}

```python
ResourceGroupConfig(
    requests: ResourceGroupLimit,
    limits: ResourceGroupLimit,
    transfer_from: List[ResourceGroupTransfer],
    transfer_to: List[ResourceGroupTransfer],
    node_filter: Dict
)
```

**参数：**

- **requests**（*ResourceGroupLimit*）

    **ResourceGroupLimit** 实例定义资源组所需的节点数。它提供以下字段：

    - **node_num**（*int*）

        所需节点数。

- **limits**（*ResourceGroupLimit*）

    **ResourceGroupLimit** 实例定义资源组所需节点的最大数量。它提供以下字段：

    - **node_num**（*int*）

        所需节点的最大数量。

- **transfer_from**（*List[ResourceGroupTransfer]*）

    一个 **ResourceGroupTransfer** 实例列表，用于定义必要转移的源资源组。**ResourceGroupTransfer** 实例提供以下字段：

    - **resource_group**（*str*）

        资源组名称。

- **transfer_to**（*List[ResourceGroupTransfer]*）

    一个 **ResourceGroupTransfer** 实例列表，用于定义必要转移的目标资源组。**ResourceGroupTransfer** 实例提供以下字段：

    - **resource_group**（*str*）

        资源组名称。

- **node_filter**（*dict*）

    用于筛选具有指定节点标签的查询节点的过滤器。它包含以下键：

    - **node_labels**（*list*）

        以键值对形式表示的节点标签，例如 `[{ "key": "QUERYNODE_LOCATION", "value": "dc1" }]`。

        <Admonition type="info" icon="📘" title="Notes">
        
        您可以为 Milvus 设置环境变量，以便在查询节点启动期间为其添加标签。例如，要添加 `QUERYNODE_LOCATION` 标签，您需要创建一个以该标签命名、以 `MILVUS_SERVER_LABEL_` 为前缀的环境变量，并为该标签设置值，如 `MILVUS_SERVER_LABEL_QUERYNODE_LOCATION=dc1`。

        </Admonition>

**返回类型：**

*ResourceGroupConfig*

**返回：**

一个 *ResourceGroupConfig* 实例。

## 示例\{#example}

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

