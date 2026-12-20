---
title: "JinaRerankFunction | Python"
slug: /python/python/JinaRerankFunction-JinaRerankFunction
sidebar_label: "JinaRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "JinaRerankFunction は、milvusmodel のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Jina AI リランキングモデルを使用しています。 | Python"
type: docx
token: E3opdXwZCoY8igxMjQ1cwsTbnzh
sidebar_position: 1
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - JinaRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# JinaRerankFunction

JinaRerankFunction は、[milvus_model](https://github.com/milvus-io/milvus-model) のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる Jina AI リランキングモデルを使用しています。

```python
pymilvus.model.reranker.JinaRerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに JinaRerankFunction を構築します。

```python
JinaRerankFunction(
    model_name: str = "jina-reranker-v2-base-multilingual",
    api_key: Optional[str] = None
)
```

**パラメーター：**

- **model_name** (*string*)

    エンコードに使用する Jina AI リランカーモデルの名前です。このパラメーターを指定しない場合は、`jina-reranker-v2-base-multilingual` が使用されます。使用可能なモデルの一覧については、[Jina AI Rerankers](https://jina.ai/reranker/) を参照してください。

- **api_key** (*string*)

    Jina AI API にアクセスするための API キーです。

## 例\{#example}

```python
from pymilvus.model.reranker import JinaRerankFunction

jina_rf = JinaRerankFunction(
    model_name="jina-reranker-v2-base-multilingual", # Defaults to \`jina-reranker-v2-base-multilingual\`
    api_key="YOUR_JINAAI_API_KEY"
)
```
