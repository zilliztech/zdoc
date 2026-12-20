---
title: "MGTEEmbeddingFunction | Python"
slug: /python/python/MGTEEmbeddingFunction-MGTEEmbeddingFunction
sidebar_label: "MGTEEmbeddingFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"MGTEEmbeddingFunction は、MGTE 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: OF1mdh4tSo8ZQQxxVgEcdITRndb
sidebar_position: 3
keywords: 
  - Elastic ベクトルデータベース
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy ベクトル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - MGTEEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# MGTEEmbeddingFunction

MGTEEmbeddingFunction は、MGTE 埋め込みモデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.hybrid.MGTEEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに MGTEEmbeddingFunction を構築します。

```python
MGTEEmbeddingFunction(
    model_name: str = "Alibaba-NLP/gte-multilingual-base",
    batch_size: int = 16,
    device: str = "",
    normalize_embeddings: bool = True,
    dimensions: Optional[int] = None,
    use_fp16: bool = False,
    return_dense: bool = True,
    return_sparse: bool = True,
    **kwargs
)
```

**パラメーター：**

- **model_name** （*string*）

    エンコードに使用する GTE 埋め込みモデルの名前です。値のデフォルトは `Alibaba-NLP/gte-multilingual-base` です。詳細は、[Models](https://huggingface.co/Alibaba-NLP) を参照してください。

- **batch_size** （*int*）

    エンコードに使用するバッチサイズです。

- **device** （*string*）

    モデルに使用するデバイスです。

- **normalize_embeddings** （*bool*）

    密な埋め込みを正規化するかどうかを指定します。

- **dimensions** （*int*）

    密な埋め込みの次元数です。指定されていない場合は、モデルのデフォルトの隠れ層サイズが使用されます。

- **use_fp16** （*bool*）

    16 ビットの浮動小数点精度を使用するかどうかを指定します。

- **return_dense** （*bool*）

    密な埋め込みを返すかどうかを指定します。

- **return_sparse** （*bool*）

    スパース埋め込みを返すかどうかを指定します。

- **kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。

## 例\{#example}

```python
from pymilvus.model.hybrid import MGTEEmbeddingFunction

ef = MGTEEmbeddingFunction(
    model_name="Alibaba-NLP/gte-multilingual-base",
)
```
