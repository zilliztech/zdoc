---
title: "AggregationHit | Java"
slug: /java/java/Vector-AggregationHit
sidebar_label: "AggregationHit"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "A single hit inside an aggregation bucket, as returned by `search()` and `hybridSearch()` when the request used `SearchAggregation`. See AggregationBucket. | Java"
type: origin
token: shared-Vector-AggregationHit
displayed_sidebar: javaSidebar

---

# AggregationHit

A single hit inside an aggregation bucket, as returned by `search()` and `hybridSearch()` when the request used `SearchAggregation`. See [AggregationBucket](./Vector-AggregationBucket).

```java
class io.milvus.v2.service.vector.response.aggregation.AggregationHit
```

**METHODS:**

- **getId()** (*Object*)

    The primary key value of the hit.

- **getScore()** (*Float*)

    The similarity score of the hit.

- **getFields()** (*Map&lt;String, Object&gt;*)

    The output field values of the hit, keyed by field name.

- **getFieldIds()** (*Map&lt;String, Long&gt;*)

    The field IDs corresponding to the entries in `fields`.

## Example\{#example}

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
