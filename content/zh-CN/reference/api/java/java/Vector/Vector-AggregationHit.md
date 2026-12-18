---
title: "AggregationHit | Java"
slug: /java/java/Vector-AggregationHit
sidebar_label: "AggregationHit"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "当请求使用 `SearchAggregation` 时，由 `search()` 和 `hybridSearch()` 返回的聚合桶中的单个命中结果。请参见 AggregationBucket。 | Java"
type: origin
token: shared-Vector-AggregationHit
displayed_sidebar: javaSidebar

---

# AggregationHit

当请求使用 `SearchAggregation` 时，由 `search()` 和 `hybridSearch()` 返回的聚合桶中的单个命中结果。请参见 [AggregationBucket](./Vector-AggregationBucket)。

```java
class io.milvus.v2.service.vector.response.aggregation.AggregationHit
```

**方法：**

- **getId()** （*Object*）

    命中结果的主键值。

- **getScore()** （*Float*）

    命中结果的相似度分数。

- **getFields()** （*Map&lt;String, Object&gt;*）

    命中结果的输出字段值，以字段名称为键。

- **getFieldIds()** （*Map&lt;String, Long&gt;*）

    与 `fields` 中各条目对应的字段 ID。

## 示例\{#example}

```java
for (List<AggregationBucket> buckets : resp.getAggregationBuckets()) {
    for (AggregationBucket bucket : buckets) {
        System.out.println(bucket.getCount());
        for (AggregationHit hit : bucket.getHits()) {
            System.out.println(hit.getId() + " -> " + hit.getScore());
        }
    }
}
```
