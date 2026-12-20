---
title: "update_replicate_configuration() | Python"
slug: /python/python/ResourceGroup-update_replicate_configuration
sidebar_label: "update_replicate_configuration()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作用于更新 Milvus 集群间的复制配置，并通过定义集群连接和复制拓扑来设置跨集群数据复制。 | Python"
type: origin
token: shared-ResourceGroup-update_replicate_configuration
displayed_sidebar: pythonSidebar

---

# update_replicate_configuration()

此操作用于更新 Milvus 集群间的复制配置，并通过定义集群连接和复制拓扑来设置跨集群数据复制。

## 请求语法\{#request-syntax}

```python
client.update_replicate_configuration(
    clusters: List[dict] = None,
    cross_cluster_topology: List[dict] = None,
    force_promote: bool = False,
    timeout: float = None
)
```

**参数：**

- **clusters**（*List[dict]* | *None*）

    集群配置列表。每个 dict 应包含 `cluster_id`（str）、`connection_param`（包含 `uri` 和 `token` 的 dict），以及可选的 `pchannels`（List[str]）。

- **cross_cluster_topology**（*List[dict]* | *None*）

    复制关系列表。每个 dict 应包含 `source_cluster_id`（str）和 `target_cluster_id`（str）。

- **force_promote**（*bool*）

    是否强制提升复制配置。将此参数设置为 **True** 会强制提升，即使目标集群尚未就绪。该值默认为 **False**。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*Status*

**返回：**

操作的状态。

**异常：**

- **ParamError**

    如果既未提供 `clusters` 也未提供 `cross_cluster_topology`，则会引发此异常。

- **[MilvusException](./Exceptions-MilvusException)**

    如果操作失败，则会引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.update_replicate_configuration(
    clusters=[
        {
            "cluster_id": "source_cluster",
            "connection_param": {
                "uri": "http://source:19530",
                "token": "source_token"
            },
        },
        {
            "cluster_id": "target_cluster",
            "connection_param": {
                "uri": "http://target:19530",
                "token": "target_token"
            },
        }
    ],
    cross_cluster_topology=[
        {
            "source_cluster_id": "source_cluster",
            "target_cluster_id": "target_cluster"
        }
    ]
)
```
