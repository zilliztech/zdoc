---
title: "BGEM3EmbeddingFunction | Python"
slug: /python/python/BGEM3EmbeddingFunction-BGEM3EmbeddingFunction
sidebar_label: "BGEM3EmbeddingFunction"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"BGEM3EmbeddingFunction は、BGE M3 モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: XYSVdCqCDoJ9Y5xqKEAceYkpnnh
sidebar_position: 1
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - BGEM3EmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# BGEM3EmbeddingFunction

**BGEM3EmbeddingFunction** は、BGE M3 モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.hybrid.BGEM3EmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに BGEM3EmbeddingFunction を構築します。

```python
BGEM3EmbeddingFunction(
    model_name: str = "BAAI/bge-m3",
    batch_size: int = 16,
    device: str = None,
    normalize_embeddings: bool = True,
    use_fp16: bool = False,
    return_dense: bool = True,
    return_sparse: bool = True,
    return_colbert_vecs: bool = False,
    **kwargs,
)
```

**パラメーター:**

- **model_name** (*string*)

    エンコードに使用するモデルの名前です。値のデフォルトは **BAAI/bge-m3**.

- **batch_size** (*int*)

    計算に使用するバッチサイズです。

- **device** (*string*)

    使用するデバイスです。CPU には **cpu**、n 番目の GPU デバイスには **cuda:n** を使用します。

- **normalize_embeddings** (*bool*)

    埋め込みベクトルを単位長に正規化するかどうかを指定します。

- **use_fp16** (*bool*)

    16 ビットの浮動小数点精度（fp16）を使用するかどうかを指定します。**device** が **cpu** の場合は **False** を指定してください。

- **return_dense** (*bool*)

    密な埋め込みベクトルを返すかどうかを指定します。

- **return_sparse** (*bool*)

    スパース埋め込みベクトルを返すかどうかを指定します。

- **return_colbert_vecs** (*bool*)

    ColBERT 形式の文脈化された埋め込みベクトルを返すかどうかを指定します。

- **&ast;&ast;kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[bge_m3](https://github.com/FlagOpen/FlagEmbedding/blob/master/FlagEmbedding/bge_m3.py) を参照してください。

## 例\{#example}

```python
from pymilvus import model

bge_m3_ef = model.hybrid.BGEM3EmbeddingFunction(
    model_name='BAAI/bge-m3', # Specify the model name
    device='cpu', # Specify the device to use, e.g., 'cpu' or 'cuda:0'
    use_fp16=False # Whether to use fp16. \`False\` for \`device='cpu'\`.
)
```

