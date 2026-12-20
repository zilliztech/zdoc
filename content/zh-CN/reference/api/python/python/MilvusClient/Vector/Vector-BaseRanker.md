---
title: "BaseRanker | Python"
slug: /python/python/Vector-BaseRanker
sidebar_label: "BaseRanker"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**BaseRanker** 是 `hybrid_search()` 所使用的所有重排策略的基类。将具体子类——`RRFRanker` 或 `WeightedRanker`——作为混合搜索的 `ranker` 参数传入，以合并底层 ANN 搜索请求的结果并对其进行排序。`ranker` 参数还接受基于 `Function` 的排序器（请参见 Function）。 | Python"
type: origin
token: shared-Vector-BaseRanker
displayed_sidebar: pythonSidebar

---

# BaseRanker

**BaseRanker** 是 `hybrid_search()` 所使用的所有重排策略的基类。将具体子类——`RRFRanker` 或 `WeightedRanker`——作为混合搜索的 `ranker` 参数传入，以合并底层 ANN 搜索请求的结果并对其进行排序。`ranker` 参数还接受基于 `Function` 的排序器（请参见 [Function](./Function-Function)）。

```python
class pymilvus.client.abstract.BaseRanker
```

**方法：**

- **dict** ()

    以字典形式返回排序器配置。

- **__str__** ()

    返回排序器配置的字符串表示形式。

## RRFRanker\{#rrfranker}

倒数排名融合（**RRF**）重排策略。它合并来自多个 ANN 搜索的排名列表，并优先考虑在各列表中持续位居前列的项。

```python
class pymilvus.RRFRanker(BaseRanker)
```

### 构造函数\{#constructor}

```python
RRFRanker(
    k: int = 60,
)
```

**参数：**

- **k** （*int*）

    RRF 公式使用的排名平滑因子。该值默认为 `60`。

## WeightedRanker\{#weightedranker}

平均加权评分重排策略。它为每个底层 ANN 搜索分配一个权重，通过加权平均合并结果，并根据相关性确定向量的优先级。

```python
class pymilvus.WeightedRanker(BaseRanker)
```

### 构造函数\{#constructor-1}

```python
WeightedRanker(
    *nums,
    norm_score: bool = True,
)
```

**参数：**

- **nums** （*float*）

    一个或多个数值权重，每个 ANN 搜索请求对应一个权重。`0.8` 表示最终得分的 80% 来自相应的搜索。

- **norm_score** （*bool*）

    是否在合并前对得分进行归一化。该值默认为 `True`。

## 示例\{#example}

```python
from pymilvus import MilvusClient, AnnSearchRequest, WeightedRanker, RRFRanker

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

reqs = [
    AnnSearchRequest(data=[[0.1, 0.2, 0.3, 0.4]], anns_field="dense", param={"metric_type": "IP"}, limit=5),
    AnnSearchRequest(data=["some text"], anns_field="sparse", param={"metric_type": "BM25"}, limit=5),
]

# Combine the results by weighted average
client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=WeightedRanker(0.8, 0.2),
    limit=5,
)

# Or use reciprocal rank fusion
client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=RRFRanker(),
    limit=5,
)
```
