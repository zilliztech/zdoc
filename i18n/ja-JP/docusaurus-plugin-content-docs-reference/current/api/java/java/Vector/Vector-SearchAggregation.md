---
title: "SearchAggregation | Java"
slug: /java/java/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`SearchAggregation` は、ベクトル検索のグループ化集計を定義します。一致するエンティティを1つ以上のフィールドでグループ化してメトリクスを計算し、グループを並べ替えて上位ヒットを返します。1つのネストされたサブ集計を含めることもできます。インスタンスを `SearchRequest.builder().searchAggregation()` に渡します。 | Java"
type: origin
token: shared-Vector-SearchAggregation
displayed_sidebar: javaSidebar

---

# SearchAggregation

`SearchAggregation` は、ベクトル検索のグループ化集計を定義します。一致するエンティティを1つ以上のフィールドでグループ化してメトリクスを計算し、グループを並べ替えて上位ヒットを返します。1つのネストされたサブ集計を含めることもできます。インスタンスを `SearchRequest.builder().searchAggregation()` に渡します。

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

**ビルダーメソッド：**

- `fields(List<String> fields)`

    グループ化するフィールド名を設定します。リストは空にできません。

- `addField(String field)`

    グループ化するフィールド名を1つ追加します。

- `size(long size)`

    返すグループ数を設定します。`0` より大きい必要があります。

- `metrics(Map<String, MetricSpec> metrics)`

    エイリアスをキーとしてメトリクス集計を設定します。

- `addMetric(String alias, MetricSpec metric)`

    エイリアスにメトリクス集計を1つ追加します。

- `order(List<OrderSpec> order)`

    返されるグループの並べ替えルールを設定します。

- `addOrder(OrderSpec order)`

    並べ替えルールを1つ追加します。

- `topHits(TopHitsSpec topHits)`

    各グループの上位ヒット集計を設定します。

- `subAggregation(SearchAggregation subAggregation)`

    各グループ内に適用されるネストされたサブ集計を設定します。

## MetricSpec\{#metricspec}

```java
MetricSpec.builder()
    .op(MetricOps op)
    .fieldName(String fieldName)
    .build();
```

- `op`（*MetricOps*）

    集計操作です。

- `fieldName`（*String*）

    対象のフィールド名です。エンティティをカウントするには、`"*"` を `MetricOps.COUNT` とともに使用します。

## OrderSpec\{#orderspec}

```java
OrderSpec.builder()
    .key(String key)
    .direction(AggDirection direction)
    .nullFirst(Boolean nullFirst)
    .build();
```

- `key`（*String*）

    メトリクスのエイリアス、`"_count"`、または `"_key"` です。

- `direction`（*AggDirection*）

    並べ替えの方向です。

- `nullFirst`（*Boolean*）

    null 値を持つグループを先頭に並べ替えるかどうかを指定します。デフォルトは `false` です。

## TopHitsSpec\{#tophitsspec}

```java
TopHitsSpec.builder()
    .size(long size)
    .sort(List<SortSpec> sort)
    .addSort(SortSpec sort)
    .build();
```

- `size`（*long*）

    グループごとに返すヒット数です。`0` より大きい必要があります。

- `sort`（*List\<SortSpec\>*）

    各グループ内のヒットに適用される並べ替えルールです。

- `addSort(SortSpec sort)`

    並べ替えルールを1つ追加します。

## SortSpec\{#sortspec}

```java
SortSpec.builder()
    .fieldName(String fieldName)
    .direction(AggDirection direction)
    .nullFirst(Boolean nullFirst)
    .build();
```

- `fieldName`（*String*）

    上位ヒットの並べ替えに使用するフィールドです。

- `direction`（*AggDirection*）

    並べ替えの方向です。

- `nullFirst`（*Boolean*）

    null 値を持つドキュメントを先頭に並べ替えるかどうかを指定します。デフォルトは `false` です。

## AggDirection\{#aggdirection}

- **ASC**

    昇順です。

- **DESC**

    降順です。

## MetricOps\{#metricops}

- **AVG**

    フィールド値の平均です。

- **SUM**

    フィールド値の合計です。

- **COUNT**

    エンティティの数です。通常は `fieldName = "*"` を使用します。

- **MIN**

    フィールド値の最小値です。

- **MAX**

    フィールド値の最大値です。

## 例\{#example}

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

**注記：**

- 最大 4 レベルの集計をサポートします。
- 合計で最大 10 個のグループ化フィールドをサポートします。
- 0 以外のオフセット、ハイブリッド検索、イテレーター、ハイライター、またはグループ化検索とは併用できません。
