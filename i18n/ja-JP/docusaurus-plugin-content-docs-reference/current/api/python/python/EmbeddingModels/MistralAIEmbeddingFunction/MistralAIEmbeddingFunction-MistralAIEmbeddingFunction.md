---
title: "MistralAIEmbeddingFunction | Python"
slug: /python/python/MistralAIEmbeddingFunction-MistralAIEmbeddingFunction
sidebar_label: "MistralAIEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"MistralAIEmbeddingFunction は、Mistral AI の埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: CvxodXz8OoWXrlxD7OVcqqJLn8e
sidebar_position: 3
keywords: 
  - ANNS
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - MistralAIEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# MistralAIEmbeddingFunction

MistralAIEmbeddingFunction は、Mistral AI の埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.MistralAIEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに MistralAIEmbeddingFunction を構築します。

```python
MistralAIEmbeddingFunction(
    api_key: str,
    model_name: str = "mistral-embed",
    **kwargs
)
```

**パラメーター：**

- **api_key**（*string*）

    Mistral AI API にアクセスするための API キーです。

- **model_name**（*string*）

    エンコードに使用する Mistral AI 埋め込みモデルの名前です。値のデフォルトは `mistral-embed` です。詳細については、[Embeddings](https://docs.mistral.ai/capabilities/embeddings/) を参照してください。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[Embedding API](https://docs.mistral.ai/api/#tag/embeddings/operation/embeddings_v1_embeddings_post) を参照してください。

## 例\{#example}

```python
from pymilvus.model.dense import MistralAIEmbeddingFunction

ef = MistralAIEmbeddingFunction(
    model_name="mistral-embed", # Defaults to \`mistral-embed\`
    api_key="MISTRAL_API_KEY" # Provide your Mistral AI API key
)
```
