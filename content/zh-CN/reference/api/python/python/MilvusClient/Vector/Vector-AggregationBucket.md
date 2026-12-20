---
title: "AggregationBucket | Python"
slug: /python/python/Vector-AggregationBucket
sidebar_label: "AggregationBucket"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Bucket 实例是 SearchAggregation 结果中的一个聚合桶，包含分组键、各指标的值、计数、命中项和嵌套子组。 | Python"
type: docx
token: PK8NdNMMnonB66xrVDbcTYdZnah
sidebar_position: 11
keywords: 
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - RAG LLM 架构
  - Zilliz
  - Zilliz Cloud
  - 云
  - AggregationBucket
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# AggregationBucket

`AggregationBucket` 表示 Search Aggregation 返回的一个桶。PyMilvus 根据服务器响应创建这些对象；应用程序不会直接构造它们。

```python
class pymilvus.AggregationBucket
```

## 属性\{#properties}

- **key** (*list[dict[str, Any]]*)

    桶键的组成部分。每个项包含 `field_name`、`field_id` 和 `value`。

- **count** (*int*)

    由 ANN 检索到并分配到该桶的 Entity 数量。

- **metrics** (*dict[str, Any]*)

    指标值，以 `SearchAggregation.metrics` 中定义的别名为键。

- **hits** (*list[[AggregationHit](./Vector-AggregationHit)]*)

    由 `TopHits` 选出的代表性 Entity。如果此层级未配置 `top_hits`，则列表为空。

- **sub_groups** (*list[AggregationBucket]*)

    由 `sub_aggregation` 生成的嵌套桶。在叶子层级，该列表为空。

这些值为 Collection 的属性会返回副本，因此修改返回的列表或字典不会更改该桶对象。

## 示例\{#example}

```python
result = client.search(
    collection_name="products",
    data=[query_vector],
    anns_field="embedding",
    search_aggregation=aggregation,
)

for bucket in result.agg_buckets[0]:
    print(bucket.key, bucket.count, bucket.metrics)
    for hit in bucket.hits:
        print(hit.pk, hit.score, hit.fields)
```
