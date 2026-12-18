---
title: "SearchAggregation | Java"
slug: /java/java/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`SearchAggregation` 定义用于向量搜索的分组聚合。它按一个或多个字段对匹配的 Entity 进行分组，计算指标，对分组排序，返回 top hits，并可包含一个嵌套子聚合。将实例传递给 `SearchRequest.builder().searchAggregation()`。 | Java"
type: origin
token: shared-Vector-SearchAggregation
displayed_sidebar: javaSidebar

---

# SearchAggregation

`SearchAggregation` 定义用于向量搜索的分组聚合。它按一个或多个字段对匹配的 Entity 进行分组，计算指标，对分组排序，返回 top hits，并可包含一个嵌套子聚合。将实例传递给 `SearchRequest.builder().searchAggregation()`。

```java
SearchAggregation.builder()
    .fields(List<String> fields)
    .size(long size)
    .metrics(Map<String, MetricSpec> metrics)
    .addMetric(String alias, MetricSpec metric)
    .order(List<OrderSpec> order)
    .addOrder(OrderSpec order)
    .topHits(TopHitsSpec topHits)
    .subAggregation(SearchAggregation subAggregation)
    .build();
```

**构建器方法：**

- `fields(List<String> fields)`

    设置分组字段名称。该列表不能为空。

- `addField(String field)`

    添加一个分组字段名称。

- `size(long size)`

    设置要返回的分组数量。该值必须大于 `0`。

- `metrics(Map<String, MetricSpec> metrics)`

    设置指标聚合，以别名作为键。

- `addMetric(String alias, MetricSpec metric)`

    在指定别名下添加一个指标聚合。

- `order(List<OrderSpec> order)`

    设置返回分组的排序规则。

- `addOrder(OrderSpec order)`

    添加一条排序规则。

- `topHits(TopHitsSpec topHits)`

    设置每个分组的 top hits 聚合。

- `subAggregation(SearchAggregation subAggregation)`

    设置应用于每个分组内部的嵌套子聚合。

## MetricSpec\{#metricspec}

```java
MetricSpec.builder()
    .op(MetricOps op)
    .fieldName(String fieldName)
    .build();
```

- `op`（*MetricOps*）

    聚合操作。

- `fieldName`（*String*）

    目标字段名称。将 `"*"` 与 `MetricOps.COUNT` 搭配使用以统计 Entity 数量。

## OrderSpec\{#orderspec}

```java
OrderSpec.builder()
    .key(String key)
    .direction(AggDirection direction)
    .nullFirst(Boolean nullFirst)
    .build();
```

- `key`（*String*）

    指标别名、`"_count"` 或 `"_key"`。

- `direction`（*AggDirection*）

    排序方向。

- `nullFirst`（*Boolean*）

    值为 null 的分组是否排在最前。该值默认为 `false`。

## TopHitsSpec\{#tophitsspec}

```java
TopHitsSpec.builder()
    .size(long size)
    .sort(List<SortSpec> sort)
    .addSort(SortSpec sort)
    .build();
```

- `size`（*long*）

    每个分组要返回的命中数。该值必须大于 `0`。

- `sort`（*List\<SortSpec\>*）

    应用于每个分组内命中的排序规则。

- `addSort(SortSpec sort)`

    添加一条排序规则。

## SortSpec\{#sortspec}

```java
SortSpec.builder()
    .fieldName(String fieldName)
    .direction(AggDirection direction)
    .nullFirst(Boolean nullFirst)
    .build();
```

- `fieldName`（*String*）

    用于对 top hits 进行排序的字段。

- `direction`（*AggDirection*）

    排序方向。

- `nullFirst`（*Boolean*）

    值为 null 的文档是否排在最前。该值默认为 `false`。

## AggDirection\{#aggdirection}

- **ASC**

    升序。

- **DESC**

    降序。

## MetricOps\{#metricops}

- **AVG**

    字段值的平均值。

- **SUM**

    字段值的总和。

- **COUNT**

    Entity 的数量。通常使用 `fieldName = "*"`。

- **MIN**

    字段值的最小值。

- **MAX**

    字段值的最大值。

## 示例\{#example}

```java
import io.milvus.v2.service.vector.request.aggregation.AggregationDirection;
import io.milvus.v2.service.vector.request.aggregation.MetricOps;
import io.milvus.v2.service.vector.request.aggregation.OrderSpec;
import io.milvus.v2.service.vector.request.aggregation.SearchAggregation;
import io.milvus.v2.service.vector.request.aggregation.TopHitsSpec;

SearchAggregation aggregation = SearchAggregation.builder()
    .addField("category")
    .size(10)
    .addMetric("avg_price", MetricSpec.builder()
        .op(MetricOps.AVG)
        .fieldName("price")
        .build())
    .addOrder(OrderSpec.builder()
        .key("avg_price")
        .direction(AggDirection.DESC)
        .build())
    .topHits(TopHitsSpec.builder()
        .size(3)
        .build())
    .build();
```

**注意：**

- 最多支持四级聚合。
- 总共最多支持十个分组字段。
- 不能与非零 offset、混合搜索、迭代器、高亮器或分组搜索组合使用。
