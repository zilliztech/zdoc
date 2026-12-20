---
title: "JinaEmbeddingFunction | Python"
slug: /python/python/JinaEmbeddingFunction-JinaEmbeddingFunction
sidebar_label: "JinaEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"JinaEmbeddingFunction は、Jina AI の埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: U7NJd5eKAo0c1TxYZndcgPj2nlc
sidebar_position: 3
keywords: 
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - knn
  - zilliz
  - zilliz cloud
  - クラウド
  - JinaEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# JinaEmbeddingFunction

JinaEmbeddingFunction は、Jina AI の埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.JinaEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに JinaEmbeddingFunction を構築します。

```python
JinaEmbeddingFunction(
    model_name: str = "jina-embeddings-v3",
    api_key: Optional[str] = None,
    task: str = "retrieval.passage",
    dimensions: Optional[int] = None,
    late_chunking: Optional[bool] = False,
    **kwargs
)
```

**パラメーター：**

- **model_name** (*string*)

    エンコードに使用する Jina AI 埋め込みモデルの名前です。使用可能な Jina AI 埋め込みモデルの名前であれば、`jina-embeddings-v3`、`jina-embeddings-v2-base-en` などの任意の名前を指定できます。このパラメーターを指定しない場合は、`jina-embeddings-v3` が使用されます。使用可能なモデルの一覧については、[Jina Embeddings](https://jina.ai/embeddings/) を参照してください。

- **api_key** (*string*)

    Jina AI API にアクセスするための API キーです。

- **task** (*string*)

    モデルが使用されるタスクの種類です。値のデフォルトは `retrieval.passage` です。指定可能な値は、`retrieval.passage`、`retrieval.query`、`separation`、`classification`、`text-matching` です。

- **dimensions** (*int*)

    出力される埋め込みの次元数です。

- **late_chunking** (*bool*)

    late chunking を使用するかどうかを指定します。値のデフォルトは `False` です。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[Embedding API](https://jina.ai/embeddings/) を参照してください。

## 例\{#example}

```python
from pymilvus.model.dense import JinaEmbeddingFunction

jina_ef = JinaEmbeddingFunction(
    model_name="jina-embeddings-v3", # Specify the model name
    api_key="YOUR_JINAAI_API_KEY" # Provide your Jina AI API key
)
```
