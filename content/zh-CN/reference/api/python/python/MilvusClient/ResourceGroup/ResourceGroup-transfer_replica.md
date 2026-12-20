---
title: "transfer_replica() | Python"
slug: /python/python/ResourceGroup-transfer_replica
sidebar_label: "transfer_replica()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会将指定数量的副本从源资源组重新分配到目标资源组。 | Python"
type: origin
token: shared-ResourceGroup-transfer_replica
displayed_sidebar: pythonSidebar

---

# transfer_replica()

此操作会将指定数量的副本从源资源组重新分配到目标资源组。

## 请求语法\{#request-syntax}

```python
transfer_replica(
    source_group: str,
    target_group: str,
    collection_name: str,
    num_replicas: int,
    timeout: Optional[float] = None,
) -> None
```

**参数：**

- **source_group**（*str*）

    **[必需]**

    此操作的源资源组名称。

- **target_group**（*str*）

    **[必需]**

    此操作的目标资源组名称。

- **collection_name**（*str*）

    **[必需]**

    要转移其副本的 Collection 名称。

- **num_replicas**（*int*）

    **[必需]**

    要转移的副本数量。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient
from pymilvus.client.constants import DEFAULT_RESOURCE_GROUP
from pymilvus.client.types import ResourceGroupConfig

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a resource group
client.create_resource_group("rg1", config=ResourceGroupConfig(
    requests={"node_num": 1},
    limits={"node_num": 1},
    transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
    transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
))

# Transfer replica to the new resource group
client.transfer_replica(
    source_group=DEFAULT_RESOURCE_GROUP,
    target_group="rg1",
    collection_name="my_collection",
    num_replicas=1,
)
```
