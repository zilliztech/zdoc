---
title: "drop_resource_group() | Python"
slug: /python/python/ResourceGroup-drop_resource_group
sidebar_label: "drop_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会删除指定的资源组。 | Python"
type: origin
token: shared-ResourceGroup-drop_resource_group
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_resource_group()

此操作会删除指定的资源组。

## 请求语法\{#request-syntax}

```python
drop_resource_group(
    name: str,
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **name** （*str*）

    要删除的资源组名称。

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 *None* 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- `MilvusException`

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

<Admonition type="info" icon="📘" title="Notes">

在删除资源组之前，请确保其配置中的所需节点数和所需节点的最大数量均为 0。

您可以使用 [update_resource_groups()](./ResourceGroup-update_resource_groups) 进行更改。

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
