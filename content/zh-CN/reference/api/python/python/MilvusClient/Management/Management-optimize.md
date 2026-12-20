---
title: "optimize() | Python"
slug: /python/python/Management-optimize
sidebar_label: "optimize()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "- isl0 (bool) - | Python"
type: docx
token: MhRidjHwYorxaexS8WXcaxWQnjd
sidebar_position: 26
keywords: 
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - 开源向量数据库
  - Zilliz
  - Zilliz Cloud
  - 云
  - optimize()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# optimize()

此操作会通过调整 Segment 大小来优化 Collection，以获得更好的查询性能。

<Admonition type="warning" icon="🚧" title="Warning">

这是预览版功能，仅限非生产用途（Benchmark、POC）。

</Admonition>

此方法执行以下操作：

1. 等待所有索引完成构建。
2. 使用可选的目标大小触发强制合并 Compaction。
3. 等待 Compaction 完成。
4. 等待索引重建完成。
5. 如果 Collection 已加载，则刷新该 Collection 的加载状态。

## 请求语法\{#request-syntax}

```python
client.optimize(
    collection_name: str,
    target_size: Optional[str] = None,
    wait: bool = True,
    timeout: Optional[float] = None
) -> Union[OptimizeResult, OptimizeTask]
```

**参数：**

- **collection_name** （*str*）

    **[必需]**

    要优化的 Collection 名称。

- **target_size** （*Optional[str]*）

    目标 Segment 大小。格式：`"1000MB"`、`"1GB"`、`"1.2gb"`。如果未提供，则使用系统默认值。

- **wait** （*bool*）

    是否等待优化完成。该值默认为 **True**。如果为 **False**，则返回一个 `OptimizeTask` 以便进行异步跟踪。

- **timeout** （*float*）

    等待优化完成的最长时间（秒）。仅在 `wait=True` 时适用。

**返回类型：**
*OptimizeResult | OptimizeTask*

当 `wait=True` 时返回一个 `OptimizeResult`，当 `wait=False` 时返回一个 `OptimizeTask`。

**返回：**

当 `wait=True` 时，返回一个包含以下成员的 **OptimizeResult**：

- **status** （*str*）

    优化状态，例如 `"success"`。

- **collection_name** （*str*）

    已优化的 Collection 名称。

- **compaction_id** （*int*）

    此优化触发的 Compaction 的 ID。

- **target_size** （*str* | *None*）

    优化时使用的目标 Segment 大小。

- **progress** （*list*）

    已完成的进度阶段列表。

当 `wait=False` 时，返回一个支持 `done()`、`progress()`、`result()` 和 `cancel()` 的 **OptimizeTask**。

**异常：**

- **ParamError**

    当 `collection_name` 无效或 `target_size` 格式不正确时，将引发此异常。

- **[MilvusException](./Exceptions-MilvusException)**

    当索引构建失败、Compaction 失败或发生超时时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient
import time

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(collection_name="book", dimension=5)

# Wait for completion
result = client.optimize(
    collection_name="book",
    target_size="1024MB",
    wait=True,
)
print(result)

# Run asynchronously
task = client.optimize(
    collection_name="book",
    target_size="1GB",
    wait=False,
)
while not task.done():
    print(f"Progress: {task.progress()}")
    time.sleep(1)
result = task.result()
print(result.status)
```
