---
title: "VoyageEmbeddingFunction | Python"
slug: /python/python/VoyageEmbeddingFunction-VoyageEmbeddingFunction
sidebar_label: "VoyageEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"VoyageEmbeddingFunction は、Voyage モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: HEyLd2lxzo3bl4xqVBOco8vWn1c
sidebar_position: 3
keywords: 
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - zilliz
  - zilliz cloud
  - クラウド
  - VoyageEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VoyageEmbeddingFunction

**VoyageEmbeddingFunction** は、Voyage モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.VoyageEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに VoyageEmbeddingFunction を構築します。

```python
VoyageEmbeddingFunction(
    model_name: str = "voyage-3-large",
    api_key: Optional[str] = None,
    embedding_type: Optional[str] = None,
    truncate: Optional[bool] = None,
    dimension: Optional[int] = None,
    **kwargs
)
```

**パラメーター：**

- **model_name** (*string*)

    エンコードに使用する Voyage モデルの名前です。使用可能な Voyage モデルの名前であれば、`voyage-3-large`、`voyage-code-3`、`voyage-2` など任意の名前を指定できます。このパラメーターを指定しない場合は、`voyage-3-large` が使用されます。使用可能なモデルの一覧については、[Voyage 公式ドキュメント](https://docs.voyageai.com/docs/embeddings) を参照してください。

- **api_key** (*string*)

    Voyage API にアクセスするための API キーです。API キーの作成方法については、[API Key and Python Client](https://docs.voyageai.com/docs/api-key-and-installation) を参照してください。

- **embedding_type** (*string*)

    返す埋め込みの種類です。`float`、`binary`、`ubinary` のいずれかです。値のデフォルトは `None` で、デフォルトの `float` 埋め込みが返されます。

- **truncate** (*bool*)

    入力テキストがモデルの最大トークン長を超えた場合に切り詰めるかどうかを指定します。値のデフォルトは `None` です。

- **dimension** (*int*)

    出力される埋め込みの次元数です。値のデフォルトは `None` で、この場合は選択したモデルのデフォルトの次元が使用されます。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[Python API](https://docs.voyageai.com/docs/embeddings#python-api) を参照してください。

## 例\{#example}

```python
from pymilvus.model.dense import VoyageEmbeddingFunction

voyage_ef = VoyageEmbeddingFunction(
    model_name="voyage-3-large", # Specify the model name
    api_key='YOUR_API_KEY' # Replace with your own Voyage API key
)
```
