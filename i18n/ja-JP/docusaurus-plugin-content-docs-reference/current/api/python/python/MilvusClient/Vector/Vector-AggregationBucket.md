---
title: "AggregationBucket | Python"
slug: /python/python/Vector-AggregationBucket
sidebar_label: "AggregationBucket"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Bucket インスタンスは SearchAggregation 結果の 1 つの集約バケットであり、グループ化キー、メトリクスごとの値、カウント、ヒット、およびネストされたサブグループを保持します。 | Python"
type: docx
token: PK8NdNMMnonB66xrVDbcTYdZnah
sidebar_position: 11
keywords: 
  - 字句検索
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - AggregationBucket
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# AggregationBucket

`AggregationBucket` は、Search Aggregation によって返される 1つのバケットを表します。PyMilvus はサーバーの応答からこれらのオブジェクトを作成します。アプリケーションはこれらを直接構築しません。

```python
class pymilvus.AggregationBucket
```

## プロパティ\{#properties}

- **key** (*list[dict[str, Any]]*)

    バケットキーの構成要素です。各項目には、`field_name`、`field_id`、および `value` が含まれます。

- **count** (*int*)

    ANN で取得され、バケットに割り当てられたエンティティの数です。

- **metrics** (*dict[str, Any]*)

    `SearchAggregation.metrics` で定義されたエイリアスをキーとするメトリクス値です。

- **hits** (*list[[AggregationHit](./Vector-AggregationHit)]*)

    `TopHits` によって選択された代表エンティティです。このレベルで `top_hits` が設定されていない場合、リストは空です。

- **sub_groups** (*list[AggregationBucket]*)

    `sub_aggregation` によって生成されたネストされたバケットです。リーフレベルでは、リストは空です。

コレクション型のプロパティはコピーを返すため、返されたリストまたは辞書を変更してもバケットオブジェクトは変更されません。

## 例\{#example}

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
