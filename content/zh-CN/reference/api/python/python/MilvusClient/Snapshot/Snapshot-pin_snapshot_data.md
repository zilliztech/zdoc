---
title: "pin_snapshot_data() | Python"
slug: /python/python/Snapshot-pin_snapshot_data
sidebar_label: "pin_snapshot_data()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会在一段时间内固定 Collection 的快照数据，以免垃圾回收在您导出或备份文件期间将其移除。 | Python"
type: docx
token: NqWDdRxKYoi6uTxHaYEcafx9nGc
sidebar_position: 7
keywords: 
  - Milvus
  - Zilliz
  - Milvus 向量 Database
  - Milvus Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - pin_snapshot_data()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# pin_snapshot_data()

此操作会在一段时间内固定 Collection 的快照数据，以免垃圾回收在您导出或备份文件期间将其移除。

## 请求语法\{#request-syntax}

```python
pin_snapshot_data(
    self,
    snapshot_name: str,
    collection_name: str,
    db_name: str = "",
    ttl_seconds: int = 0,
    timeout: Optional[float] = None,
    **kwargs,
) -> int
```

**参数：**

- **snapshot_name** （*str*）

    要固定的快照名称。

- **collection_name** （*str*）

    该快照所属的 Collection。

- **db_name** （*str*）

    Database 名称。留空则使用当前活动的 Database。

- **ttl_seconds** （*int*）

    该 pin 的生存时间，以秒为单位。`0` 使用服务器默认的 TTL。

- **timeout** （*Optional[float]*）

    此操作的超时时间，以秒为单位。

- **kwargs** （*dict*）

    传递给底层 RPC 的其他请求选项。

**返回类型：**

*int*

**返回：**

用于通过 `unpin_snapshot_data()` 释放该 pin 的 `pin_id`。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当无法固定快照或请求失败时引发。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

pin_id = client.pin_snapshot_data(
    snapshot_name="backup_20260509",
    collection_name="products",
    ttl_seconds=3600,
)

# Copy snapshot data to external storage here.

client.unpin_snapshot_data(pin_id=pin_id)
```
