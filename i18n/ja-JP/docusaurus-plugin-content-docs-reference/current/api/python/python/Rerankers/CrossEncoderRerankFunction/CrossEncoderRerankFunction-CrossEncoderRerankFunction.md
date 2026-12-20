---
title: "CrossEncoderRerankFunction | Python"
slug: /python/python/CrossEncoderRerankFunction-CrossEncoderRerankFunction
sidebar_label: "CrossEncoderRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "CrossEncoderRerankFunction は、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返す milvusmodel のクラスです。この機能は、基盤となる Cross-Encoder リランキングモデルを使用しています。 | Python"
type: docx
token: HVGNdMYOvojQoXxvDmEcnHYanMh
sidebar_position: 1
keywords: 
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - zilliz
  - zilliz cloud
  - クラウド
  - CrossEncoderRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CrossEncoderRerankFunction

**CrossEncoderRerankFunction** は、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返す [milvus_model](https://github.com/milvus-io/milvus-model) のクラスです。この機能は、基盤となる Cross-Encoder リランキングモデルを使用しています。

```python
pymilvus.model.reranker.CrossEncoderRerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに CrossEncoderRerankFunction を構築します。

```python
CrossEncoderRerankFunction(
    model_name: str = "",
    device: str = "",
    batch_size: int = 32,
    activation_fct: Any = None,
    **kwargs,
)
```

**パラメーター：**

- **model_name** (*string*)

    使用するモデルの名前です。利用可能な Cross-Encoder モデル名（`cross-encoder/ms-marco-TinyBERT-L-2-v2`、`cross-encoder/ms-marco-MiniLM-L-2-v2` など）を指定できます。このパラメーターを指定しない場合は、空の文字列が使用されます。利用可能なモデルの一覧については、[Pretrained Cross-Encoders](https://www.sbert.net/docs/pretrained_cross-encoders.html) を参照してください。

- **device** (*string*)

    モデルの実行に使用するデバイスです。CPU には `cpu`、n 番目の GPU デバイスには `cuda:n` を指定できます。

- **batch_size** (*int*)

    計算のバッチサイズです。

- **activation_fct**

    モデルのロジット出力に適用される活性化関数です。

- **&ast;&ast;kwargs**

    モデルの初期化時に追加のキーワード引数を渡せるようにします。詳細については、[cross_encoder](https://www.sbert.net/docs/package_reference/cross_encoder.html#cross-encoder) を参照してください。

## 例\{#example}

```python
from pymilvus.model.reranker import CrossEncoderRerankFunction

# Define the rerank function
ce_rf = CrossEncoderRerankFunction(
    model_name="cross-encoder/ms-marco-MiniLM-L-6-v2",  # Specify the model name. Defaults to an empty string.
    device="cpu" # Specify the device to use, e.g., 'cpu' or 'cuda:0'
)
```
