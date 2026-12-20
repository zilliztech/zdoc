---
title: "TEIRerankFunction | Python"
slug: /python/python/TEIRerankFunction-TEIRerankFunction
sidebar_label: "TEIRerankFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**TEIRerankFunction** は、milvus_model のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Text Embeddings Inference（TEI）リランキングモデルを使用しています。 | Python"
type: origin
token: shared-TEIRerankFunction-TEIRerankFunction
displayed_sidebar: pythonSidebar

---

# TEIRerankFunction

**TEIRerankFunction** は、[milvus_model](https://github.com/milvus-io/milvus-model) のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Text Embeddings Inference（TEI）リランキングモデルを使用します。

```python
pymilvus.model.reranker.TEIRerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに TEIRerankFunction を構築します。

```python
TEIRerankFunction(
    api_url: str
)
```

**パラメーター：**

- **api_url** (*string*)

    **[必須]**

    ランキングに使用する Text Embeddings Inference（TEI）リランキングサービスの URL です。

    このクラスは、指定した URL に `/rerank` を追加して、リランキングエンドポイントを構成します。

## 例\{#example}

```python
from pymilvus.model.reranker import TEIRerankFunction

# Define the rerank function
tei_rf = TEIRerankFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI reranking service
)
```
