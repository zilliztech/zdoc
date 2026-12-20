---
title: "dump_messages() | Python"
slug: /python/python/Management-dump_messages
sidebar_label: "dump_messages()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会转储物理通道中位于指定消息 ID 和 timetick 之间的消息。 | Python"
type: docx
token: W2HMdGNjrokVNvxQqYEcFR5Yn4g
sidebar_position: 16
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - dump_messages()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# dump_messages()

此操作使用服务器流式 RPC 转储 WAL 范围中的消息，以进行数据抢救。此操作通常用于强制故障转移之后：在旧主节点上调用 `get_replicate_info()` 获取抢救检查点，然后转储尚未同步到新主节点的消息。

## 请求语法\{#request-syntax}

```python
client.dump_messages(
    pchannel: str,
    start_message_id: Dict,
    start_timetick: int = 0,
    end_timetick: int = 0,
    timeout: Optional[float] = None
) -> Generator[dict]
```

**参数：**

- **pchannel** （*str*）

    **[必需]**

    要从中转储消息的物理通道名称。

- **start_message_id** （*dict*）

    **[必需]**

    WAL 中的起始位置。一个包含键 **id** （*str*）和 **wal_name** （*str*）的字典。此参数可直接接受 `get_replicate_info()["salvage_checkpoint"]["message_id"]` 的值。

- **start_timetick** （*int*）

    仅转储 timetick 大于或等于此值的消息。值 **0** 表示没有下限。

- **end_timetick** （*int*）

    仅转储 timetick 小于或等于此值的消息。值 **0** 表示没有限制——服务器会持续流式传输，直到 RPC 被取消；与未设置超时结合使用时，迭代会无限期阻塞。

- **timeout** （*Optional[float]*）

    应用于整个流的超时时间，单位为秒。

**返回类型：**

*Generator[dict]*

**返回：**

一个生成器，每条消息生成一个包含以下成员的字典：

- **message_id** （*dict* | *None*）

    消息在 WAL 中的位置，包含键 **id** （*str*）和 **wal_name** （*str*）。

- **payload** （*bytes*）

    消息的原始负载。

- **properties** （*dict*）

    消息的属性。

**异常：**

- **ParamError**

    在调用时，如果 **pchannel** 或 **start_message_id** 缺失或无效，则会抛出此异常。

- **[MilvusException](./Exceptions-MilvusException)**

    如果服务器在迭代期间报告错误，则会抛出此异常。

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
ckpt = info["salvage_checkpoint"]

for msg in client.dump_messages(
    pchannel="by-dev-rootcoord-dml_0",
    start_message_id=ckpt["message_id"],
    start_timetick=ckpt["time_tick"],
    end_timetick=0,
):
    print(msg["message_id"], len(msg["payload"]))
```

## 相关方法\{#related-methods}

- [get_replicate_info()](./Management-get_replicate_info)

- [update_replicate_configuration()](./ResourceGroup-update_replicate_configuration)
