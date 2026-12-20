---
title: "create_resource_group() | Python"
slug: /python/python/ResourceGroup-create_resource_group
sidebar_label: "create_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会创建资源组。无论资源组是否存在，此操作始终成功。 | Python"
type: origin
token: shared-ResourceGroup-create_resource_group
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_resource_group()

此操作会创建资源组。无论资源组是否存在，此操作始终成功。

<Admonition type="info" icon="📘" title="Notes">

Milvus 实例初始会有一个默认资源组，其中包含所有可用的查询节点。

为优化资源利用率，您可以创建其他资源组，从默认组中重新分配特定查询节点，并将 Collection 加载到这些新配置的资源组中。

这种方式可确保为 Collection 分配专用查询节点，从而实现高效且隔离的搜索服务。

有关资源组的详细信息，请参见 [管理资源组](https://milvus.io/docs/resource_group.md#Manage-Resource-Groups)。

</Admonition>

## 请求语法\{#request-syntax}

```python
create_resource_group(
    name: str,
    timeout: Optional[float] = None,
    **kwargs
) -> None
```

**参数：**

- **name** （*str*）

    要创建的资源组名称。

- **config** （*[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)*）

    一个 **[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)** 对象。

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

