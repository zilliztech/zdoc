---
title: "TopHits | Python"
slug: /python/python/Vector-TopHits
sidebar_label: "TopHits"
beta: PUBLIC
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "TopHits インスタンスは、各 SearchAggregation バケットから返される代表エンティティを構成します。 | Python"
type: docx
token: PszSdqvtRo4t96xrW0ycWlVAnfc
sidebar_position: 17
keywords: 
  - Milvus オープンソース
  - Milvus の仕組み
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - TopHits
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# TopHits

`TopHits` インスタンスは、各 `SearchAggregation` バケットから返される代表エンティティを構成します。

```python
class pymilvus.TopHits
```

## コンストラクター\{#constructor}

```python
TopHits(
    size: int,
    sort: list[dict[str, str]] | None = None,
)
```

**パラメーター：**

- **size** (*int*) **[必須]**

    各バケットから返される代表エンティティの最大数です。値は正の整数である必要があります。

- **sort** (*list[dict[str, str]] | None*)

    ヒットの並べ替えルールは、リストの順序で評価されます。各項目は、スカラーフィールド名または `_score` を `"asc"` または `"desc"` にマッピングする単一キーの辞書です。省略した場合、サーバーはデフォルトのヒット順序を使用します。

**戻り値の型：**

*TopHits*

**例外：**

- **ParamError**

    `size` が正の整数でない場合、または `sort` が有効な並べ替え方向を持つ単一キーの辞書のリストでない場合にスローされます。

## 例\{#example}

```python
from pymilvus import SearchAggregation, TopHits

aggregation = SearchAggregation(
    fields=["brand"],
    size=10,
    top_hits=TopHits(
        size=3,
        sort=[{"rating": "desc"}, {"_score": "desc"}],
    ),
)
```
