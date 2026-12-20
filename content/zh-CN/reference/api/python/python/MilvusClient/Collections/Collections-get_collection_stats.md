---
title: "get_collection_stats() | Python"
slug: /python/python/Collections-get_collection_stats
sidebar_label: "get_collection_stats()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作会列出针对指定 Collection 收集的统计信息。 | Python"
type: docx
token: VfaldXzLUocBrJxffw6cJHPinlh
sidebar_position: 13
keywords: 
  - 向量 Database 比较
  - Faiss
  - 视频搜索
  - AI 幻觉
  - zilliz
  - zilliz cloud
  - 云
  - get_collection_stats()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# get_collection_stats()

此操作会列出针对指定 Collection 收集的统计信息。

## 请求语法\{#request-syntax}

```python
get_collection_stats(
    collection_name: str,
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict
```

**参数：**

- **collection_name** (*str*)

    **[必需]**

    Collection 的名称。

- **timeout** (*Optional[float]*)

    此操作的超时时间。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **\&ast;\&ast;kwargs**

    用于将来扩展的其他关键字参数。

**返回类型：**

*dict*

**返回：**

一个包含在指定 Collection 上收集的统计信息的字典。

```python
{
    'row_count': 0
}
```

<Admonition type="info" icon="📘" title="Notes">

您插入的数据在最终保存前会经过处理。最初，这些数据会以数据流的形式到达。然后，这些数据会作为 Entity 存储在 Segment 中。Milvus 会选择合适的 growing Segment 以流式方式存储数据，直到其达到上限并封存。

但请注意，由于不包含流式数据，显示的行数可能与插入的记录数不一致。

</Admonition>

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="my_collection",
    dimension=5,
)

stats = client.get_collection_stats(
    collection_name="my_collection"
)

print(stats)
# Output: {'row_count': 0}
```
