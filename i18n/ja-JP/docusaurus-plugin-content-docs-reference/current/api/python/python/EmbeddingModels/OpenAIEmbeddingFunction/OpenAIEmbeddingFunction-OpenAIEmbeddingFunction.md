---
title: "OpenAIEmbeddingFunction | Python"
slug: /python/python/OpenAIEmbeddingFunction-OpenAIEmbeddingFunction
sidebar_label: "OpenAIEmbeddingFunction"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"OpenAIEmbeddingFunction は、OpenAI のモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: QPcodlsnAoSMvIxEFmlcMNPbntd
sidebar_position: 3
keywords: 
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - knn
  - zilliz
  - zilliz cloud
  - クラウド
  - OpenAIEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# OpenAIEmbeddingFunction

**OpenAIEmbeddingFunction** は、OpenAI のモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.OpenAIEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに OpenAIEmbeddingFunction を構築します。

```python
OpenAIEmbeddingFunction(
    model_name: str = "text-embedding-ada-002", 
    api_key: Optional[str] = None,
    base_url: Optional[str] = None,
    dimensions: Optional[int] = None,
    **kwargs
)
```

**パラメーター：**

- **model_name**（*string*）

    エンコードに使用する OpenAI モデルの名前です。有効なオプションは **text-embedding-3-small**、**text-embedding-3-large**、および **text-embedding-ada-002**（デフォルト）です。

- **api_key**（*string*）

    OpenAI API にアクセスするための API キーです。指定しない場合、コードはフォールバックとして環境変数で API キーを確認します。

- **base_url**（*string*）

    テキストを埋め込みにエンコードするために使用する OpenAI API エンドポイントのベース URL です。値のデフォルトは **None** で、デフォルトのエンドポイントにある公開 OpenAI API サーバーを使用します。

- **dimensions**（*int*）

    結果として出力される埋め込みの次元数です。**text-embedding-3** 以降のモデルでのみサポートされます。

- **&ast;&ast;kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[Client](https://github.com/openai/openai-python/blob/main/src/openai/_client.py) を参照してください。

## 例\{#example}

```python
from pymilvus import model

openai_ef = model.dense.OpenAIEmbeddingFunction(
    model_name='text-embedding-3-large', # Specify the model name
    dimensions=512 # Set the embedding dimensionality according to MRL feature.
)
```

