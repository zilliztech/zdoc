---
title: "VoyageRerankFunction | Python"
slug: /python/python/VoyageRerankFunction-VoyageRerankFunction
sidebar_label: "VoyageRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "VoyageRerankFunction は、milvusmodel のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Voyage リランキングモデルを使用しています。 | Python"
type: docx
token: Smobd2lIho2yQPxtRhLcLcKznCf
sidebar_position: 1
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - VoyageRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VoyageRerankFunction

**VoyageRerankFunction** は、[milvus_model](https://github.com/milvus-io/milvus-model) のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Voyage リランキングモデルを使用します。

```python
pymilvus.model.reranker.VoyageRerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに VoyageRerankFunction を構築します。

```python
VoyageRerankFunction(
    model_name: str = "rerank-2",
    api_key: Optional[str] = None
)
```

**パラメーター：**

- **model_name** (*string*)

    ランキングに使用する Voyage リランカーモデルの名前です。利用可能な Voyage リランカーモデル名のいずれかを指定できます。例えば、`rerank-2`、`rerank-lite-1` などです。このパラメーターを指定しない場合は、`rerank-2` が使用されます。利用可能なモデルの一覧については、[Voyage 公式ドキュメント](https://docs.voyageai.com/docs/rerank) を参照してください。

- **api_key** (*string*)

    Voyage API にアクセスするための API キーです。API キーの作成方法については、[API Key and Python Client](https://docs.voyageai.com/docs/api-key-and-installation) を参照してください。

## 例\{#example}

```python
from pymilvus.model.reranker import VoyageRerankFunction

# Define the rerank function
voyage_rf = VoyageRerankFunction(
    model_name="rerank-2",  # Specify the model name. Defaults to \`rerank-2\`.
    api_key=VOYAGE_API_KEY # Replace with your Voyage API key
)
```
