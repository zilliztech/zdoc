---
title: "BM25EmbeddingFunction | Python"
slug: /python/python/BM25EmbeddingFunction-BM25EmbeddingFunction
sidebar_label: "BM25EmbeddingFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "BM25EmbeddingFunction は、BM25 モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-BM25EmbeddingFunction
displayed_sidebar: pythonSidebar

---

# BM25EmbeddingFunction

BM25EmbeddingFunction は、BM25 モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.sparse.bm25.BM25EmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに BM25EmbeddingFunction を構築します。

```python
BM25EmbeddingFunction(
    analyzer: Analyzer = None,
    corpus: Optional[List] = None,
    k1: float = 1.5,
    b: float = 0.75,
    epsilon: float = 0.25,
    num_workers: int = 1,
)
```

**パラメーター：**

- **analyzer** (*object*)

    テキストのトークン化に使用する Analyzer オブジェクトです。指定しない場合は、組み込みの英語アナライザーが使用されます。詳細については参照してください。

- **corpus** (*list*)

    モデルのフィッティングに使用するドキュメントのコーパスを表す文字列のリストです。

- **k1** (*float*)

    BM25 の k1 パラメーターです。浮動小数点値で、デフォルト値は **1.5** です。これはドキュメントの用語正規化を制御します。

- **b** (*float*)

    BM25 の b パラメーターです。浮動小数点値で、デフォルト値は **0.75** です。これはフィールド長の正規化を制御します。

- **epsilon** (*float*)

    デフォルト値が **0.25** の浮動小数点値です。idf 値を平滑化するために使用されます。

- **num_workers** (*int*)

    並列化に使用するワーカープロセスの数です。デフォルト値は **1** です。

## 例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

corpus = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

bm25_ef = BM25EmbeddingFunction(analyzer)
```
