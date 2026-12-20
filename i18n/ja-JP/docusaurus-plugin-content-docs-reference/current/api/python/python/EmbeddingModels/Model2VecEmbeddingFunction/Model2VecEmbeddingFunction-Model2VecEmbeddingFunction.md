---
title: "Model2VecEmbeddingFunction | Python"
slug: /python/python/Model2VecEmbeddingFunction-Model2VecEmbeddingFunction
sidebar_label: "Model2VecEmbeddingFunction"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"Model2VecEmbeddingFunction は、model2vec モジュールを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: WiT4dJ1SJod0fdx4z23cwFbAn7c
sidebar_position: 3
keywords: 
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - Model2VecEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# Model2VecEmbeddingFunction

**Model2VecEmbeddingFunction** は、model2vec モジュールを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.Model2VecEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに Model2VecEmbeddingFunction を構築します。

```python
Model2VecEmbeddingFunction(
    model_source: Union[str, Path] = "minishlab/potion-base-8M",
    **kwargs
)
```

**パラメーター：**

- **model_source (string) -**

    モデルのソースです。Hugging Face のモデル識別子または model2vec 埋め込みモデルへのローカルパスを指定できます。 

    Hugging Face モデル識別子の有効なオプションは、**minishlab/potion-base-8M**（デフォルト）、**minishlab/potion-base-4M**, **minishlab/potion-base-2M**, **minishlab/potion-base-32M**, **minishlab/potion-retrieval-32M** です。

- **&ast;&ast;kwargs**

    Hugging Face Hub からモデルを読み込む際のモデルの初期化に、huggingface 認証トークンなどのパラメーターを含む追加のキーワード引数を渡すことができます。

## 例\{#example}

```python
from pymilvus import model

model2vec_ef = model.dense.Model2VecEmbeddingFunction(
    model_source="minishlab/potion-base-8M" # Specify the model source (loads from Hugging Face or local path)
)
```

