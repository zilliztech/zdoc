---
title: "list_resource_groups() | Python"
slug: /python/python/ResourceGroup-list_resource_groups
sidebar_label: "list_resource_groups()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会列出所有可用的资源组。 | Python"
type: origin
token: shared-ResourceGroup-list_resource_groups
displayed_sidebar: pythonSidebar

---

# list_resource_groups()

此操作会列出所有可用的资源组。

## 请求语法\{#request-syntax}

```python
list_resource_groups(
    timeout: Optional[float] = None
) -> List[str]
```

**参数：**

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*List*

**返回：**

资源组名称列表。

**异常：**

- `MilvusException`

    当此操作期间发生任何错误时，将引发此异常。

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
