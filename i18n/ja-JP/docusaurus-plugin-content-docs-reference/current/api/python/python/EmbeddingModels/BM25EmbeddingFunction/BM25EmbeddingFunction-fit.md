---
title: "fit() | Python"
slug: /python/python/BM25EmbeddingFunction-fit
sidebar_label: "fit()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定されたコーパスを使用して、BM25 ランキングスコアの計算に必要な各種統計量をフィッティングします。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-fit
displayed_sidebar: pythonSidebar

---

# fit()

この操作は、指定されたコーパスを使用して、BM25 ランキングスコアの計算に必要な各種統計量をフィッティングします。

## リクエスト構文\{#request-syntax}

```python
fit(
    corpus: List[str], 
)
```

**パラメーター：**

- **corpus** (*string*)

    モデルのフィッティングに使用するドキュメントを表す文字列のリストです。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を実行しようとした場合に、この例外がスローされます。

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

# Fit the model on the corpus to get the statstics of the corpus.
bm25_ef.fit(corpus)
```
