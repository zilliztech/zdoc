---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/SpladeEmbeddingFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"SpladeEmbeddingFunction のこの操作は、テキスト文字列のリストを受け取り、それらを直接ベクトル埋め込みにエンコードします。 | Python\" | Python"
type: docx
token: LJqud2x3AojxV4xKONocTe4YnFb
sidebar_position: 4
keywords: 
  - 近似最近傍探索
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - zilliz
  - zilliz cloud
  - クラウド
  - \_\_call\_\_()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[SpladeEmbeddingFunction](./SpladeEmbeddingFunction-SpladeEmbeddingFunction) のこの操作は、テキスト文字列のリストを受け取り、それらを直接ベクトル埋め込みにエンコードします。

結果のプルーニングに **k_tokens_document** または **k_tokens_query** を利用し、**doc_instruction** または **query_instruction** を先頭に追加できる [encode_documents()](./SpladeEmbeddingFunction-encode_documents) または [encode_queries()](./SpladeEmbeddingFunction-encode_queries) とは異なり、**\_\_call\_\_()** メソッドは、命令を先頭に追加したり結果をプルーニングしたりするオプションを提供せず、埋め込みを直接返します。

## リクエスト構文\{#request-syntax}

```python
# Instance created
splade_ef = SpladeEmbeddingFunction()

# __call__ method will be called
splade_ef(
    texts: List[str]
) -> csr_array
```

**パラメーター：**

- **texts** (*List[str]*)

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルへ渡されるテキストを表します。モデルは、リスト内の各文字列に対して埋め込みベクトルを生成します。

**戻り値の型：**

*csr_array*

**戻り値：**

ドキュメントの埋め込みを表す圧縮スパース行行列です。

**例外：**

- **ImportError**

    transformers ライブラリがインストールされていない場合、この例外が発生します。

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を実行しようとした場合、この例外が発生します。

## 例\{#example}

```python
from pymilvus import model

splade_ef = model.sparse.SpladeEmbeddingFunction(
    model_name="naver/splade-cocondenser-selfdistil", 
    device="cpu"
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

splade_ef(docs)

# <3x30522 sparse array of type '<class 'numpy.float32'>'
#   with 298 stored elements in Compressed Sparse Row format>
```
