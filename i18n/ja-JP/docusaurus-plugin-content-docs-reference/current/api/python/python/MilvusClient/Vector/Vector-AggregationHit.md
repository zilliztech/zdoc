---
title: "AggregationHit | Python"
slug: /python/python/Vector-AggregationHit
sidebar_label: "AggregationHit"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"Hit インスタンスはアグリゲーションバケット内の 1つのドキュメントであり、プライマリキー、類似度スコア、出力フィールドを保持します。 | Python"
type: docx
token: SSsbdMWqsoapZ8xQSRtcOXdInAh
sidebar_position: 12
keywords: 
  - LLM のハルシネーション
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - zilliz
  - zilliz cloud
  - クラウド
  - AggregationHit
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# AggregationHit

`AggregationHit` は、`AggregationBucket` 内で代表的なヒットとして返される 1つのエンティティを表します。PyMilvus はサーバーの応答からこれらのオブジェクトを作成します。アプリケーションはこれらを直接構築しません。

```python
class pymilvus.AggregationHit
```

## プロパティとメソッド\{#properties-and-methods}

- **pk** (*int | str | None*)

    エンティティのプライマリキーです。

- **score** (*float*)

    エンティティに対して返されるベクトル類似度スコアまたは距離です。

- **fields** (*dict[str, Any]*)

    フィールド名をキーとする、要求された出力フィールドです。

- **field_ids()** (*dict[str, int]*)

    返された各フィールド名から数値のスキーマフィールド ID へのマッピングを返します。

`fields` と `field_ids()` のマッピングはコピーです。これらを変更しても、ヒットオブジェクトは変更されません。

## 例\{#example}

```python
bucket = result.agg_buckets[0][0]

for hit in bucket.hits:
    print(hit.pk)
    print(hit.score)
    print(hit.fields)
    print(hit.field_ids())
```
