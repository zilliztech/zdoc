---
title: "get_flush_all_state() | Python"
slug: /python/python/Management-get_flush_all_state
sidebar_label: "get_flush_all_state()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回 flush-all 操作是否已完成。请在调用 `flushall()` 后使用此操作检查 flush 状态。 | Python"
type: docx
token: Y1ZHdwi2wotA3wxwZGsc0Nsnnvc
sidebar_position: 20
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量数据库
  - zilliz
  - zilliz cloud
  - 云
  - get_flush_all_state()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_flush_all_state()

此操作返回 flush-all 操作是否已完成。请在调用 `flush_all()` 后使用此操作检查 flush 状态。

## 请求语法\{#request-syntax}

```python
client.get_flush_all_state(
    flush_all_ts: int,
    timeout: float = None
) -> bool
```

**参数：**

- **flush_all_ts** （*int*）

    **[必需]**

    flush-all 操作返回的时间戳，用于标识目标 flush-all 轮次。

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

**返回类型：**

*bool*

**返回：**

如果 flush-all 操作已完成，则返回 **True**；否则返回 **False**。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.flush_all()

# Check if flush completed
is_done = client.get_flush_all_state(flush_all_ts=1)
print(is_done)  # True or False
```
