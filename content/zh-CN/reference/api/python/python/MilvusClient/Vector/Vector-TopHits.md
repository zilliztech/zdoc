---
title: "TopHits | Python"
slug: /python/python/Vector-TopHits
sidebar_label: "TopHits"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "TopHits 实例用于配置从每个 SearchAggregation 分桶返回的代表性 Entity。 | Python"
type: docx
token: PszSdqvtRo4t96xrW0ycWlVAnfc
sidebar_position: 17
keywords: 
  - Milvus 开源
  - Milvus 的工作原理
  - Zilliz 向量 Database
  - Zilliz Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - TopHits
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# TopHits

`TopHits` 实例用于配置从每个 `SearchAggregation` 分桶返回的代表性 Entity。

```python
class pymilvus.TopHits
```

## 构造函数\{#constructor}

```python
TopHits(
    size: int,
    sort: list[dict[str, str]] | None = None,
)
```

**参数：**

- **size** （*int*） **[必需]**

    从每个分桶返回的代表性 Entity 的最大数量。该值必须为正整数。

- **sort** （*list[dict[str, str]] | None*）

    命中排序规则按列表顺序评估。每个项都是一个单键字典，将标量字段名或 `_score` 映射到 `"asc"` 或 `"desc"`。如果省略，服务器将使用其默认命中顺序。

**返回类型：**

*TopHits*

**异常：**

- **ParamError**

    当 `size` 不是正整数，或 `sort` 不是具有有效方向的单键字典列表时抛出。

## 示例\{#example}

```python
from pymilvus import SearchAggregation, TopHits

aggregation = SearchAggregation(
    fields=["brand"],
    size=10,
    top_hits=TopHits(
        size=3,
        sort=[{"rating": "desc"}, {"_score": "desc"}],
    ),
)
```
