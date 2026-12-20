---
title: "get_replicate_configuration() | Python"
slug: /python/python/ResourceGroup-get_replicate_configuration
sidebar_label: "get_replicate_configuration()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作从 Milvus 检索当前的跨集群复制拓扑和设置。 | Python"
type: origin
token: shared-ResourceGroup-get_replicate_configuration
displayed_sidebar: pythonSidebar

---

# get_replicate_configuration()

此操作从 Milvus 检索当前的跨集群复制拓扑和设置。

## 请求语法\{#request-syntax}

```python
get_replicate_configuration(
    self,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**参数：**

- **timeout**（*Optional[float]*）

    此操作的超时时间，单位为秒。

- **kwargs**（*dict*）

    传递给底层 RPC 的其他请求选项。

**返回类型：**

*ReplicateConfiguration*

**返回：**

当前的复制配置，包括集群定义和跨集群拓扑。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当无法获取复制元数据或请求失败时会引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

config = client.get_replicate_configuration()
print(config)
```
