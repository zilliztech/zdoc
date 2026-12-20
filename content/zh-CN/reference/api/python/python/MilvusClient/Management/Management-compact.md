---
title: "compact() | Python"
slug: /python/python/Management-compact
sidebar_label: "compact()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会启动 Compaction 作业，将 Collection 中的小 Segment 合并，以改善存储布局和查询效率。 | Python"
type: docx
token: CQawdFCJcodv5lx91kBck7rLnwh
sidebar_position: 2
keywords: 
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - 智能体 RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - compact()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# compact()

此操作会启动 Compaction 作业，将 Collection 中的小 Segment 合并，以改善存储布局和查询效率。

## 请求语法\{#request-syntax}

```python
compact(
    collection_name: str,
    is_clustering: Optional[bool] = False,
    is_l0: Optional[bool] = False,
    target_size: Optional[int] = None,
    target_size_unit: str = "mb",
    timeout: Optional[float] = None,
    **kwargs,
) -> int
```

**参数：**

- **collection_name**（*str*） -

    **[必需]**

    目标 Collection 的名称。

- **is_clustering**（*bool*） -

    是否执行聚类 Compaction。该值默认为 **False**。

- **is_l0**（*bool*） -

    是否执行 L0 Compaction，其专门通过将删除操作合并到现有数据 Segment 中来处理 L0 Segment。该值默认为 **False**。

- **target_size**（*int*） -

    执行 Compaction 后的目标 Segment 大小。该值必须为正整数。单位由 **target_size_unit** 指定（默认为 MB）。如果未提供，服务器将使用其默认目标大小。

- **target_size_unit**（*str*） -

    target_size 的单位。支持的值包括："b"、"kb"、"mb"（默认）、"gb"、"tb" 和 "pb"。该值在发送到服务器之前会转换为 MB。

- **timeout**（*float*） -

    此操作的超时时长。将其设置为 **None** 表示当收到任何响应或发生任何错误时，此操作即超时。

- **kwargs**（*dict*） -

    可选的请求上下文参数。

**返回类型：**

*int*

**返回：**

用于后续状态查询的 Compaction 作业 ID。

Compaction 作业 ID，可用于获取 Compaction 状态。

**异常：**

- **ParamError**

    当 `target_size` 不是整数或 `target_size_unit` 无效时会引发此异常。

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection and insert some data
client.create_collection(collection_name="book_catalog", dimension=4)
client.insert(collection_name="book_catalog", data=[{"id": i, "vector": [0.1] * 4} for i in range(10)])

# Flush the data so that the inserted segments are sealed and become compactable
client.flush(collection_name="book_catalog")

job_id = client.compact(
    collection_name="book_catalog",
    target_size=1024,
    target_size_unit="mb",
)

print(job_id)
```
