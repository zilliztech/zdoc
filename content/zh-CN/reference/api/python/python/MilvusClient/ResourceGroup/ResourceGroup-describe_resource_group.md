---
title: "describe_resource_group() | Python"
slug: /python/python/ResourceGroup-describe_resource_group
sidebar_label: "describe_resource_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会列出指定资源组的详细信息。 | Python"
type: origin
token: shared-ResourceGroup-describe_resource_group
displayed_sidebar: pythonSidebar

---

# describe_resource_group()

此操作会列出指定资源组的详细信息。

## 请求语法\{#request-syntax}

```python
describe_resource_group(
    name: str,
    timeout: Optional[float] = None
) -> ResourceGroupInfo
```

**参数：**

- **name** （*str*）

    要描述的资源组名称。

- **timeout** （*float* | *None*）

    此操作的超时持续时间。将其设置为 *None* 表示当收到响应或发生错误时，此操作即超时。

**返回类型：**

*ResourceGroupInfo*

**返回：**

一个包含指定资源组详细信息的 **ResourceGroupInfo** 对象。

```python
ResourceGroupInfo:
<name:rg1>, # resource group name
<capacity:1>, # resource group capacity
<num_available_node:1>, # resource group node num
<num_loaded_replica:{'hello_milvus': 1}>, # collection loaded replica num in resource group
<num_outgoing_node:{}>, # node num which still in use by replica in other resource group
<num_incoming_node:{}>, # node num which is in use by replica but belong to other resource group 
<config:requests { # resource group config
  node_num: 1
}
limits {
  node_num: 1
}
transfer_from {
  resource_group: "__default_resource_group"
}
transfer_to {
  resource_group: "__default_resource_group"
}
>,
<nodes:[NodeInfo: # node detailed info
<node_id: 1>,
<address:ip:port>,
<hostname: hostname>]>
```

**参数：**

- **name** （*str*）

    指定资源组的名称。

- **capacity** （*number*）

    已转移到此资源组的查询节点数量。

- **num_available_replica** （*Object*）

    一个对象，包含按 Collection 统计的可用副本数，其中键为 Collection 名称，值为各自的副本数。

- **num_outgoing_node**: （*Object*）

    一个对象，包含按 Collection 统计的传出节点数，这些节点由在此资源组中加载的副本访问；其中键为 Collection 名称，值为各自的传出节点数。

- **num_incoming_node**: （*Object*）

    一个对象，包含按 Collection 统计的传入节点数，这些节点由在此资源组中加载的副本访问；其中键为 Collection 名称，值为各自的传入节点数。

- **config** （*[ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig)*）

    指定资源组在 [ResourceGroupConfig](./ResourceGroup-ResourceGroupConfig) 实例中的配置。

**异常：**

- `MilvusException`

    如果此操作期间发生任何错误，则会引发此异常。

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

collection_name = "hello_milvus"
client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

## create resource group
print("create resource group")
client.create_resource_group("rg1", config=ResourceGroupConfig(
                requests={"node_num": 1},
                limits={"node_num": 1},
                transfer_from=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
                transfer_to=[{"resource_group": DEFAULT_RESOURCE_GROUP}],
            ))

## describe resource group
print("describe rg1")
result = client.describe_resource_group("rg1")
print(result)
```
