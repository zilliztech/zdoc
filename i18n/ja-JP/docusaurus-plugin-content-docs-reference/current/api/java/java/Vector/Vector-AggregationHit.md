---
title: "AggregationHit | Java"
slug: /java/java/Vector-AggregationHit
sidebar_label: "AggregationHit"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "集約バケット内の単一のヒットであり、リクエストで `SearchAggregation` を使用した場合に `search()` および `hybridSearch()` から返されます。AggregationBucket を参照してください。 | Java"
type: origin
token: shared-Vector-AggregationHit
displayed_sidebar: javaSidebar

---

# AggregationHit

集約バケット内の単一のヒットであり、リクエストで `SearchAggregation` を使用した場合に `search()` および `hybridSearch()` から返されます。詳細は、[AggregationBucket](./Vector-AggregationBucket) を参照してください。

```java
class io.milvus.v2.service.vector.response.aggregation.AggregationHit
```

**メソッド：**

- **getId()** (*Object*)

    ヒットのプライマリキー値です。

- **getScore()** (*Float*)

    ヒットの類似度スコアです。

- **getFields()** (*Map&lt;String, Object&gt;*)

    フィールド名をキーとするヒットの出力フィールド値です。

- **getFieldIds()** (*Map&lt;String, Long&gt;*)

    `fields` 内のエントリに対応するフィールド ID です。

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
