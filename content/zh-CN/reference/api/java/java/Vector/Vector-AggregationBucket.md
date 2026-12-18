---
title: "AggregationBucket | Java"
slug: /java/java/Vector-AggregationBucket
sidebar_label: "AggregationBucket"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "当请求使用 `SearchAggregation` 时，由 `search()` 和 `hybridSearch()` 返回的桶聚合结果中的一个桶。每个桶按配置的分组字段对匹配的 Entity 进行分组。 | Java"
type: origin
token: shared-Vector-AggregationBucket
displayed_sidebar: javaSidebar

---

# AggregationBucket

当请求使用 `SearchAggregation` 时，由 `search()` 和 `hybridSearch()` 返回的桶聚合结果中的一个桶。每个桶按配置的分组字段对匹配的 Entity 进行分组。

```java
class io.milvus.v2.service.vector.response.aggregation.AggregationBucket
```

**方法：**

- **getKey()** （*List&lt;KeyEntry&gt;*）

    分组键条目。每个 **KeyEntry** 具有以下 getter：

    - `getFieldId()` （*Long*）

        分组字段的 ID。

    - `getFieldName()` （*String*）

        分组字段的名称。

    - `getValue()` （*Object*）

        分组字段的值。

- **getCount()** （*long*）

    此桶中的 Entity 数量。

- **getMetrics()** （*Map&lt;String, Object&gt;*）

    以别名为键的计算指标值（例如 `avg_price`）。

- **getHits()** （*List&lt;AggregationHit&gt;*）

    当配置了 `top_hits` 时，此桶的 top hits。请参见 [AggregationHit](./Vector-AggregationHit)。

- **getSubGroups()** （*List&lt;AggregationBucket&gt;*）

    当请求配置了 `sub_aggregation` 时的嵌套子聚合桶。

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
