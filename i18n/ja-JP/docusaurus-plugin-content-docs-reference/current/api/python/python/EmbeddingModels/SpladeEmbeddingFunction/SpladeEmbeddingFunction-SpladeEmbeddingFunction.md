---
title: "SpladeEmbeddingFunction | Python"
slug: /python/python/SpladeEmbeddingFunction-SpladeEmbeddingFunction
sidebar_label: "SpladeEmbeddingFunction"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"SpladeEmbeddingFunction は、SPLADE モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。 | Python\" | Python"
type: docx
token: UdeRd0YVhoDBeVxrQaBcoikVnAI
sidebar_position: 3
keywords: 
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - SpladeEmbeddingFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# SpladeEmbeddingFunction

**SpladeEmbeddingFunction** は、SPLADE モデルを使用してテキストを埋め込みにエンコードし、Milvus での埋め込み検索をサポートする pymilvus のクラスです。

```python
pymilvus.model.sparse.SpladeEmbeddingFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに SpladeEmbeddingFunction を構築します。

```python
SpladeEmbeddingFunction(
    model_name: str = "naver/splade-cocondenser-ensembledistil",
    batch_size: int = 32,
    query_instruction: str = "",
    doc_instruction: str = "",
    device: Optional[str] = "cpu",
    k_tokens_query: Optional[int] = None,
    k_tokens_document: Optional[int] = None,
    **kwargs,
)
```

**パラメーター：**

- **model_name** (*string*)

    エンコードに使用する SPLADE モデルの名前です。有効なオプションは、**naver/splade-cocondenser-ensembledistil**（デフォルト）、**naver/splade_v2_max**, **naver/splade_v2_distil**, および **naver/splade-cocondenser-selfdistil**. 詳細については、[Play with models](https://github.com/naver/splade?tab=readme-ov-file#playing-with-the-model) を参照してください。

- **batch_size** (*int*)

    計算に使用するバッチサイズです。

- **query_instruction** (*string*)

    エンコードに使用するクエリです。

- **doc_instruction** (*string*)

    エンコードに使用するドキュメントです。

- **device** (*string*)

    使用するデバイスです。CPU には **cpu**、n 番目の GPU デバイスには **cuda:n** を使用します。

- **k_tokens_query** (*int*)

    クエリのエンコードに使用する上位トークンの数です。指定しない場合は、すべての非ゼロトークンを使用します。

- **k_tokens_document** (*int*)

    ドキュメントのエンコードに使用する上位トークンの数です。指定しない場合は、すべての非ゼロトークンを使用します。

- **&ast;&ast;kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[AutoModelForMaskedLM](https://huggingface.co/docs/transformers/model_doc/auto#transformers.AutoModelForMaskedLM) を参照してください。

## 例\{#example}

```python
from pymilvus import model

splade_ef = model.sparse.SpladeEmbeddingFunction(
    model_name="naver/splade-cocondenser-selfdistil", 
    device="cpu"
)
```
