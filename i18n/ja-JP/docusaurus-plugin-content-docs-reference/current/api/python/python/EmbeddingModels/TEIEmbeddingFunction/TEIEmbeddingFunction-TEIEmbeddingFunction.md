---
title: "TEIEmbeddingFunction | Python"
slug: /python/python/TEIEmbeddingFunction-TEIEmbeddingFunction
sidebar_label: "TEIEmbeddingFunction"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "**TEIEmbeddingFunction** は、Text Embeddings Inference（TEI）サービスを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-TEIEmbeddingFunction
displayed_sidebar: pythonSidebar

---

# TEIEmbeddingFunction

**TEIEmbeddingFunction** は、Text Embeddings Inference（TEI）サービスを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする [pymilvus](https://github.com/milvus-io/pymilvus) のクラスです。

```python
pymilvus.model.dense.TEIEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに TEIEmbeddingFunction を構築します。

```python
TEIEmbeddingFunction(
    api_url: str,
    dimensions: Optional[int] = None
)
```

**パラメーター：**

- **api_url**（*string*）

    **[必須]**

    エンコードに使用する Text Embeddings Inference（TEI）サービスの URL です。

    このクラスは、指定された URL に `/v1/embeddings` を付加して、エンコード用のエンドポイントを構成します。

- **dimensions**（*int*）

    出力される埋め込みの次元数です。

    この値のデフォルトは **None** です。この場合、クラスは TEI サービスにテストリクエストを送信して次元を決定します。

## 例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)
```
