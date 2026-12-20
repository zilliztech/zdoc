---
title: "list_refresh_external_collection_jobs() | Python"
slug: /python/python/Collections-list_refresh_external_collection_jobs
sidebar_label: "list_refresh_external_collection_jobs()"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有或指定 Collection 的外部 Collection 刷新作业。 | Python"
type: docx
token: VkBFdLHwao9hVMxzRurcBYIynFh
sidebar_position: 29
keywords: 
  - 大语言模型
  - 向量化
  - k 近邻算法
  - ANNS
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_refresh_external_collection_jobs()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_refresh_external_collection_jobs()

此操作会列出所有或指定 Collection 的外部 Collection 刷新作业。

## 请求语法\{#request-syntax}

```python
def list_refresh_external_collection_jobs(
    collection_name: str = "",
    timeout: Optional[float] = None,
    **kwargs,
) -> List
```

**参数：**

- **collection_name** （*string*） -

    目标 Collection 的名称。如果未指定此参数，则会返回所有外部 Collection 的刷新作业。

- **timeout** （*float*） -

    此操作的超时时长。

    将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

**返回类型：**

*List*

**返回：**

一个 **RefreshExternalCollectionJobInfo** 对象列表，每个对象记录一个外部 Collection 刷新作业的详细信息。

```python
{
    'job_id': 4325693842392,
    'collection_name': 'test_collection',
    'state': 'RefreshInProgress',
    'progress': 67,
    'reason': ''
    'external_source': 's3://s3.<region-id>.amazonaws.com/<bucket>/' 
    'start_time': 1776470400000
    'end_time': 1776470434567    
}
```

**参数：**

- **job_id** （*int*） -

    当前请求中指定的作业 ID。

- **collection_name** （*string*） -

    在 `refresh_external_collection()` 中指定的外部 Collection 的名称。

- **state** （*string*） -

    指定作业的当前状态。刷新作业会从 `RefreshInProgress` 转变为 `RefreshCompleted` 或 `RefreshFailed`。可能的值为：

    - RefreshPending

    - RefreshInProgress

    - RefreshFailed

    - RefreshCompleted

- **progress** （*int*） -

    指定作业的当前进度。该值为 0 到 100 之间的整数。

- **external_source** （*str*） -

    在 `refresh_external_collection()` 中指定的外部源 URI。

- **external_specs** （*str*） -

    在 `refresh_external_collection()` 中指定的外部规格。

- **reason** （*str*） -

    如果刷新操作失败，则为错误提示。正常情况下为空字符串。

- **start_time** （*int*） -

    指定作业开始时的毫秒级时间戳。

- **end_time** （*int*） -

    指定作业结束时的毫秒级时间戳。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

# 1. Set up a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. List the refresh jobs of all external collections
jobs = client.list_refresh_external_collection_jobs()
print(jobs)

# 3. List the refresh jobs of a specific external collection
jobs = client.list_refresh_external_collection_jobs(
    collection_name="test_collection"
)
for job in jobs:
    print(job)
```

