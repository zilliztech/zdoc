---
title: "BGERerankFunction | Python"
slug: /python/python/BGERerankFunction-BGERerankFunction
sidebar_label: "BGERerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "BGERerankFunction は milvusmodel のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる BGE リランキングモデルを使用します。 | Python"
type: docx
token: GxAZd9O9gozzhExhMHWcMnXPngh
sidebar_position: 1
keywords: 
  - milvus
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - BGERerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# BGERerankFunction

**BGERerankFunction** は、[milvus_model](https://github.com/milvus-io/milvus-model) のクラスで、クエリとドキュメントを入力として受け取り、埋め込みの代わりに類似度スコアを直接返します。この機能は、基盤となる BGE リランキングモデルを使用します。

```python
pymilvus.model.reranker.BGERerankFunction
```

## コンストラクター\{#constructor}

一般的なユースケース向けに BGERerankFunction を構築します。

```python
BGERerankFunction(
    model_name: str = "BAAI/bge-reranker-v2-m3",
    use_fp16: bool = True,
    batch_size: int = 32,
    normalize: bool = True,
    device: Optional[Union[str, List]] = None,
    query_max_length: int = 256,
    max_length: int = 512,
    **kwargs
)
```

**パラメーター:**

- **model_name** (*string*)

    使用するモデルの名前です。利用可能な BGE リランカーモデル名のいずれかを指定できます。例えば、`BAAI/bge-reranker-base`、`BAAI/bge-reranker-large` などです。このパラメーターを指定しない場合は、`BAAI/bge-reranker-v2-m3` が使用されます。利用可能なモデルの一覧については、[Model List](https://github.com/FlagOpen/FlagEmbedding/tree/master/FlagEmbedding/llm_reranker#model-list) を参照してください。

- **use_fp16** (*bool*)

    16 ビットの浮動小数点精度（fp16）を使用するかどうかを指定します。`device` が `cpu` の場合は、値は `false` です。

- **batch_size** (*int*)

    計算に使用するバッチサイズです。

- **normalize** (*bool*)

    リランキングスコアを正規化するかどうかを指定します。

- **device** (*string*)

    省略可能です。モデルの実行に使用するデバイスです。指定しない場合は、モデルは CPU 上で実行されます。CPU には `cpu`、n 番目の GPU デバイスには `cuda:n` を指定できます。

- **query_max_length** (*int*)

    クエリトークンの最大長です。デフォルト値は **256** です。

- **max_length** (*int*)

    クエリとドキュメントのペアのトークンの最大長です。デフォルト値は **512** です。

- **&ast;&ast;kwargs**

    モデルの初期化に追加のキーワード引数を渡せるようにします。詳細については、[FlagAutoReranker](https://github.com/FlagOpen/FlagEmbedding/blob/master/FlagEmbedding/llm_reranker/reranker.py) を参照してください。

## 例\{#example}

```python
from pymilvus.model.reranker import BGERerankFunction

# Define the rerank function
bge_rf = BGERerankFunction(
    model_name="BAAI/bge-reranker-v2-m3",  # Specify the model name. Defaults to \`BAAI/bge-reranker-v2-m3\`.
    device="cpu" # Specify the device to use, e.g., 'cpu' or 'cuda:0'
)
```
