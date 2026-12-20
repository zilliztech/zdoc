---
title: "SentenceTransformerEmbeddingFunction | Python"
slug: /python/python/SentenceTransformerEmbeddingFunction-SentenceTransformerEmbeddingFunction
sidebar_label: "SentenceTransformerEmbeddingFunction"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"SentenceTransformerEmbeddingFunction は、Sentence Transformer モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: JOFedA4h8otTjHxsYQ7cnjsunHd
sidebar_position: 3
keywords: 
  - 埋め込みモデル
  - 画像類似検索
  - コンテキストウィンドウ
  - 自然言語検索
  - zilliz
  - zilliz cloud
  - クラウド
  - SentenceTransformerEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# SentenceTransformerEmbeddingFunction

**SentenceTransformerEmbeddingFunction** は、Sentence Transformer モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.dense.SentenceTransformerEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに SentenceTransformerEmbeddingFunction を構築します。

```python
SentenceTransformerEmbeddingFunction(
    model_name: str = "all-MiniLM-L6-v2",
    batch_size: int = 32,
    query_instruction: str = "",
    doc_instruction: str = "",
    device: str = "cpu",
    normalize_embeddings: bool = True,
    **kwargs
)
```

**パラメーター：**

- **model_name** (*string*)

    エンコードに使用する Sentence Transformer モデルの名前です。値のデフォルトは **all-MiniLM-L6-v2** です。Sentence Transformers の事前トレーニング済みモデルを任意に使用できます。利用可能なモデルの一覧については、[事前トレーニング済みモデル](https://www.sbert.net/docs/pretrained_models.html) を参照してください。

- **batch_size** (*int*)

    計算に使用するバッチサイズです。

- **query_instruction** (*string*)

    特定のモデルで埋め込み品質を向上させるため、クエリテキストの先頭に文脈指示を追加します（例：「Represent the Wikipedia question for retrieving supporting documents:」）。

- **doc_instruction** (*string*)

    特定のモデルで埋め込み品質を向上させるため、ドキュメントテキストの先頭に文脈指示を追加します（例：「Represent the Wikipedia document for retrieval:」）。

- **device** (*string*)

    使用するデバイスです。CPU には **cpu**、n 番目の GPU デバイスには **cuda:n** を使用します。

- **normalize_embeddings** (*bool*)

    返されるベクトルを長さ 1 に正規化するかどうかを指定します。この場合、コサイン類似度の代わりに、より高速なドット積（util.dot_score）を使用できます。

- **&ast;&ast;kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[SentenceTransformer](https://github.com/UKPLab/sentence-transformers/blob/master/sentence_transformers/SentenceTransformer.py) を参照してください。

## 例\{#example}

```python
from pymilvus import model

sentence_transformer_ef = model.dense.SentenceTransformerEmbeddingFunction(
    model_name='all-MiniLM-L6-v2', # Specify the model name
    device='cpu' # Specify the device to use, e.g., 'cpu' or 'cuda:0'
)
```
