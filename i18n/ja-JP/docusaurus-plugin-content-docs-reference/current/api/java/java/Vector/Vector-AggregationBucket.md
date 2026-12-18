---
title: "AggregationBucket | Java"
slug: /java/java/Vector-AggregationBucket
sidebar_label: "AggregationBucket"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "リクエストで `SearchAggregation` が使用された場合に、`search()` および `hybridSearch()` から返されるバケット集計結果の1つのバケットです。各バケットは、設定されたグループ化フィールドごとに、一致するエンティティをグループ化します。 | Java"
type: origin
token: shared-Vector-AggregationBucket
displayed_sidebar: javaSidebar

---

# AggregationBucket

リクエストで `SearchAggregation` が使用された場合に、`search()` および `hybridSearch()` から返されるバケット集計結果の1つのバケットです。各バケットは、設定されたグループ化フィールドごとに、一致するエンティティをグループ化します。

```java
class io.milvus.v2.service.vector.response.aggregation.AggregationBucket
```

**メソッド：**

- **getKey()** (*List&lt;KeyEntry&gt;*)

    グループ化キーのエントリです。各 **KeyEntry** には、次のゲッターがあります。

    - `getFieldId()` (*Long*)

        グループ化されたフィールドの ID です。

    - `getFieldName()` (*String*)

        グループ化されたフィールドの名前です。

    - `getValue()` (*Object*)

        グループ化されたフィールドの値です。

- **getCount()** (*long*)

    このバケット内のエンティティの数です。

- **getMetrics()** (*Map&lt;String, Object&gt;*)

    エイリアスをキーとする、計算済みのメトリクス値です（例：`avg_price`）。

- **getHits()** (*List&lt;AggregationHit&gt;*)

    `top_hits` が設定されている場合の、このバケットの上位ヒットです。[AggregationHit](./Vector-AggregationHit) を参照してください。

- **getSubGroups()** (*List&lt;AggregationBucket&gt;*)

    リクエストで `sub_aggregation` が設定されている場合の、ネストされたサブ集計バケットです。

## 例\{#example}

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
