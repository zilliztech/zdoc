---
title: "BaseRanker | Python"
slug: /python/python/Vector-BaseRanker
sidebar_label: "BaseRanker"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**BaseRanker** は、`hybrid_search()` で使用されるすべての再ランキング戦略の基底クラスです。ハイブリッド検索の `ranker` 引数として具体的なサブクラス（`RRFRanker` または `WeightedRanker`）を渡すことで、基盤となる ANN 検索リクエストの結果を統合して並べ替えます。`ranker` パラメーターは、`Function` ベースのランカーも受け入れます（Function を参照）。 | Python"
type: origin
token: shared-Vector-BaseRanker
displayed_sidebar: pythonSidebar

---

# BaseRanker

**BaseRanker** は、`hybrid_search()` で使用されるすべての再ランキング戦略の基底クラスです。ハイブリッド検索の `ranker` 引数として具体的なサブクラス（`RRFRanker` または `WeightedRanker`）を渡すことで、基盤となる ANN 検索リクエストの結果を統合して並べ替えます。`ranker` パラメーターは、`Function` ベースのランカーも受け入れます（[Function](./Function-Function) を参照）。

```python
class pymilvus.client.abstract.BaseRanker
```

**メソッド：**

- **dict** ()

    ランカーの設定を辞書として返します。

- **__str__** ()

    ランカーの設定の文字列表現を返します。

## RRFRanker\{#rrfranker}

Reciprocal Rank Fusion（**RRF**）による再ランキング戦略です。複数の ANN 検索から得られたランク付きリストを統合し、各リストの上位付近に一貫して現れる項目を優先します。

```python
class pymilvus.RRFRanker(BaseRanker)
```

### コンストラクター\{#constructor}

```python
RRFRanker(
    k: int = 60,
)
```

**パラメーター：**

- **k** (*int*)

    RRF の計算式で使用される順位の平滑化係数です。デフォルト：`60`。

## WeightedRanker\{#weightedranker}

Average Weighted Scoring による再ランキング戦略です。基盤となる各 ANN 検索に重みを割り当て、結果を加重平均で統合し、関連性に基づいてベクトルを優先します。

```python
class pymilvus.WeightedRanker(BaseRanker)
```

### コンストラクター\{#constructor-1}

```python
WeightedRanker(
    *nums,
    norm_score: bool = True,
)
```

**パラメーター：**

- **nums** (*float*)

    1つ以上の数値の重みです。ANN 検索リクエストごとに1つ指定します。値が `0.8` の場合、最終スコアの 80% が対応する検索から得られることを意味します。

- **norm_score** (*bool*)

    スコアを統合する前に正規化するかどうかを指定します。デフォルト：`True`。

## 例\{#example}

```python
from pymilvus import MilvusClient, AnnSearchRequest, WeightedRanker, RRFRanker

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

reqs = [
    AnnSearchRequest(data=[[0.1, 0.2, 0.3, 0.4]], anns_field="dense", param={"metric_type": "IP"}, limit=5),
    AnnSearchRequest(data=["some text"], anns_field="sparse", param={"metric_type": "BM25"}, limit=5),
]

# Combine the results by weighted average
client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=WeightedRanker(0.8, 0.2),
    limit=5,
)

# Or use reciprocal rank fusion
client.hybrid_search(
    collection_name="my_collection",
    reqs=reqs,
    ranker=RRFRanker(),
    limit=5,
)
```
