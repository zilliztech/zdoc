---
title: "update_resource_groups() | Python"
slug: /python/python/ResourceGroup-update_resource_groups
sidebar_label: "update_resource_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会更新指定资源组的配置。 | Python"
type: origin
token: shared-ResourceGroup-update_resource_groups
displayed_sidebar: pythonSidebar

---

# update_resource_groups()

此操作会更新指定资源组的配置。

## 请求语法\{#request-syntax}

```python
update_resource_groups(
    configs: Dict[str, ResourceGroupConfig],
    timeout: Optional[float] = None
) -> None
```

**参数：**

- **configs** （*Dict[str, [ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)]*）

    一个字典，键为资源组名称，值为更新后的资源组配置。该值应为 **[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)** 对象。

- **timeout** （*float* | *None*）

    此操作的超时时间。将其设置为 *None* 表示收到响应或发生错误时，此操作会超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- `MilvusException`

    如果此操作过程中发生任何错误，则会引发此异常。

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
