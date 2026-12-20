---
title: "get_replicate_info() | Python"
slug: /python/python/Management-get_replicate_info
sidebar_label: "get_replicate_info()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作获取源集群和源 pchannel 的复制检查点状态。 | Python"
type: docx
token: C5UqdwH46o2mt1xleeRcx51knJA
sidebar_position: 22
keywords: 
  - 向量 Database 对比
  - Faiss
  - 视频搜索
  - AI 幻觉
  - Zilliz
  - Zilliz Cloud
  - 云
  - get_replicate_info()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_replicate_info()

此操作检索源集群和源物理通道（pchannel）的复制检查点状态。它通常用于检查跨集群复制的进度，并在强制故障转移前获取恢复检查点。

## 请求语法\{#request-syntax}

```python
client.get_replicate_info(
    source_cluster_id: str,
    target_pchannel: str,
    timeout: Optional[float] = None
) -> dict
```

**参数：**

- **source_cluster_id**（*str*）

    **[必需]**

    源集群的 ID。

- **target_pchannel**（*str*）

    **[必需]**

    属于源集群的 pchannel。该 proto 字段的命名属于历史遗留且具有误导性；此处预期的值是由 **source_cluster_id** 指定的集群的 pchannel。

- **timeout**（*Optional[float]*）

    RPC 超时时间，单位为秒。

**返回类型：**

*dict*

**返回：**

一个包含以下成员的字典：

- **checkpoint**（*dict* | *None*）

    当前复制位置；如果不存在检查点，则为 **None**。

- **salvage_checkpoint**（*dict* | *None*）

    先前执行强制提升时最后已知的位置，或者未执行强制提升时为 **None**。

每个不为 **None** 的检查点字典包含以下键：

- **cluster_id**（*str*）

    集群的 ID。

- **pchannel**（*str*）

    物理通道名称。

- **message_id**（*dict* | *None*）

    WAL 中的消息位置。包含键 **id**（*str*）和 **wal_name**（*str*）。

- **time_tick**（*int*）

    检查点的时间刻度。

**异常：**

- **ParamError**

    当 **source_cluster_id** 或 **target_pchannel** 为空时抛出。

- **[MilvusException](./Exceptions-MilvusException)**

    当 RPC 失败时，将抛出此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

info = client.get_replicate_info(
    source_cluster_id="primary",
    target_pchannel="by-dev-rootcoord-dml_0",
)
print(info["checkpoint"])
print(info["salvage_checkpoint"])
```

## 相关方法\{#related-methods}

- [dump_messages()](./Management-dump_messages)

- [update_replicate_configuration()](./ResourceGroup-update_replicate_configuration)

- [get_replicate_configuration()](./ResourceGroup-get_replicate_configuration)
