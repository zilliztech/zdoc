---
title: "SearchAggregation | Python"
slug: /python/python/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "SearchAggregation 实例定义向量搜索的一个分桶聚合层级。 | Python"
type: docx
token: Ccr8dU36Lo7Wz9xhDozcrtGenAd
sidebar_position: 16
keywords: 
  - ANNS
  - 向量搜索
  - knn 算法
  - HNSW
  - Zilliz
  - Zilliz Cloud
  - 云
  - SearchAggregation
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# SearchAggregation

`SearchAggregation` 实例定义向量搜索的一个分桶聚合层级。它控制分桶键、分桶数量上限、每个分桶的指标、分桶排序、代表性命中结果和可选的嵌套聚合。

```python
class pymilvus.SearchAggregation
```

## 构造函数\{#constructor}

```python
SearchAggregation(
    fields: list[str],
    size: int,
    metrics: dict[str, dict[str, str]] | None = None,
    order: list[dict[str, str]] | None = None,
    top_hits: TopHits | None = None,
    sub_aggregation: SearchAggregation | None = None,
)
```

**参数：**

- **fields** （*list[str]*） **[必需]**

    构成分桶键的非空标量字段名称列表。多个字段按列表顺序构成复合键。不接受 `meta["region"]` 等 JSON 路径。

- **size** （*int*） **[必需]**

    此聚合层级返回的最大分桶数量。该值必须是正整数。

- **metrics** （*dict[str, dict[str, str]] | None*）

    每个分桶的指标定义。每个键都是指标别名，每个值都是格式为 `{operation: field}` 的单键字典。支持的操作有 `count`、`sum`、`avg`、`min` 和 `max`。只有 `count` 接受 `"*"`；其他操作需要字段名称或 `_score`。

- **order** （*list[dict[str, str]] | None*）

    按列表顺序应用的分桶排序规则。每一项必须包含一个指标别名、`_count` 或 `_key`，并映射到 `"asc"` 或 `"desc"`。

- **top_hits** （*[TopHits](./Vector-TopHits) | None*）

    配置从每个分桶返回的代表性 Entity。

- **sub_aggregation** （*SearchAggregation | None*）

    在当前层级的每个分桶下定义嵌套分桶层级。

**返回类型：**

*SearchAggregation*

**异常：**

- **ParamError**

    在字段为空或无效、size 非正、指标定义不受支持、排序键或方向无效，或对象类型错误时引发。

## 示例\{#example}

```python
from pymilvus import SearchAggregation, TopHits

aggregation = SearchAggregation(
    fields=["category"],
    size=5,
    metrics={
        "product_count": {"count": "*"},
        "avg_price": {"avg": "price"},
    },
    order=[{"product_count": "desc"}, {"_key": "asc"}],
    sub_aggregation=SearchAggregation(
        fields=["brand"],
        size=3,
        top_hits=TopHits(
            size=2,
            sort=[{"rating": "desc"}, {"_score": "desc"}],
        ),
    ),
)
```
