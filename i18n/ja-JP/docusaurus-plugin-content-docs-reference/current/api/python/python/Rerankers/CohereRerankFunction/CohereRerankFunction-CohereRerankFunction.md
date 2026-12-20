---
title: "CohereRerankFunction | Python"
slug: /python/python/CohereRerankFunction-CohereRerankFunction
sidebar_label: "CohereRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "CohereRerankFunction は milvusmodel のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Cohere リランキングモデルを使用します。 | Python"
type: docx
token: GAWOdft83oZPvHxtxzZcjrQunGg
sidebar_position: 1
keywords: 
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - CohereRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CohereRerankFunction

**CohereRerankFunction** は、[milvus_model](https://github.com/milvus-io/milvus-model) のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Cohere リランキングモデルを使用します。

```python
pymilvus.model.reranker.CohereRerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに CohereRerankFunction を構築します。

```python
CohereRerankFunction(
    model_name: str = "rerank-english-v3.0",
    api_key: Optional[str] = None,
    return_documents: bool = True,
    **kwargs
)
```

**パラメーター：**

- **model_name** (*string*)

    使用するモデルの名前です。利用可能な Cohere リランカーモデル名のいずれかを指定できます。例えば、`rerank-english-v3.0`、`rerank-multilingual-v3.0` などです。このパラメーターを指定しない場合は、`rerank-english-v3.0` が使用されます。利用可能なモデルの一覧については、[Rerank](https://docs.cohere.com/docs/rerank-2) を参照してください。

- **api_key** (*string*)

    Cohere API にアクセスするための API キーです。API キーの作成方法については、[Cohere ダッシュボード](https://dashboard.cohere.com/api-keys) を参照してください。

- **return_documents** (*bool*)

    返される各 `RerankResult` に元のドキュメントテキストを含めるかどうかを指定します。デフォルトは **True** です。

- **kwargs**

    リランキング API に追加のキーワード引数を渡せるようにします。詳細については、[Rerank](https://docs.cohere.com/reference/rerank) を参照してください。

## 例\{#example}

```python
from pymilvus.model.reranker import CohereRerankFunction

# Define the rerank function
cohere_rf = CohereRerankFunction(
    model_name="rerank-english-v3.0",  # Specify the model name. Defaults to \`rerank-english-v3.0\`.
    api_key=COHERE_API_KEY # Replace with your Cohere API key
)
```
