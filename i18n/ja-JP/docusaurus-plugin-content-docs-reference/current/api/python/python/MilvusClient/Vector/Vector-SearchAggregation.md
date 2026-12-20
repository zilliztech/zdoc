---
title: "SearchAggregation | Python"
slug: /python/python/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "SearchAggregation インスタンスは、ベクトル検索のバケット集計の 1 レベルを定義します。 | Python"
type: docx
token: Ccr8dU36Lo7Wz9xhDozcrtGenAd
sidebar_position: 16
keywords: 
  - ANNS
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - SearchAggregation
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# SearchAggregation

`SearchAggregation` インスタンスは、ベクトル検索のバケット集計の 1 レベルを定義します。バケットキー、バケット上限、バケットごとのメトリクス、バケットの並び順、代表ヒット、およびオプションのネストされた集計を制御します。

```python
class pymilvus.SearchAggregation
```

## コンストラクター\{#constructor}

```python
SearchAggregation(
    fields: list[str],
    size: int,
    metrics: dict[str, dict[str, str]] | None = None,
    order: list[dict[str, str]] | None = None,
    top_hits: TopHits | None = None,
    sub_aggregation: SearchAggregation | None = None,
)
```

**パラメーター：**

- **fields** (*list[str]*) **[必須]**

    バケットキーを構成する空でないスカラーフィールド名のリストです。複数のフィールドは、リストの順序で複合キーを構成します。`meta["region"]` などの JSON パスは受け付けられません。

- **size** (*int*) **[必須]**

    この集計レベルで返されるバケットの最大数です。値は正の整数である必要があります。

- **metrics** (*dict[str, dict[str, str]] | None*)

    バケットごとのメトリクス定義です。各キーはメトリクスのエイリアスで、各値は `{operation: field}` 形式の単一キーの辞書です。サポートされている演算は `count`、`sum`、`avg`、`min`、`max` です。`"*"` を受け付けるのは `count` のみです。その他の演算には、フィールド名または `_score` が必要です。

- **order** (*list[dict[str, str]] | None*)

    バケットの並び順ルールは、リストの順序で評価されます。各項目には、メトリクスエイリアス、`_count`、または `_key` のいずれか 1つを、`"asc"` または `"desc"` にマッピングして含める必要があります。

- **top_hits** (*[TopHits](./Vector-TopHits) | None*)

    各バケットから返される代表エンティティを設定します。

- **sub_aggregation** (*SearchAggregation | None*)

    現在のレベルの各バケットの下に、ネストされたバケットレベルを定義します。

**戻り値の型：**

*SearchAggregation*

**例外：**

- **ParamError**

    空または無効なフィールド、正でないサイズ、サポートされていないメトリクス定義、無効な並び順キーまたは方向、または型が正しくないオブジェクトの場合にスローされます。

## 例\{#example}

```python
from pymilvus import SearchAggregation, TopHits

aggregation = SearchAggregation(
    fields=["category"],
    size=5,
    metrics={
        "product_count": {"count": "*"},
        "avg_price": {"avg": "price"},
    },
    order=[{"product_count": "desc"}, {"_key": "asc"}],
    sub_aggregation=SearchAggregation(
        fields=["brand"],
        size=3,
        top_hits=TopHits(
            size=2,
            sort=[{"rating": "desc"}, {"_score": "desc"}],
        ),
    ),
)
```
