---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/TEIEmbeddingFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "TEIEmbeddingFunction のこの操作は、テキスト文字列のリストを受け取り、それらを直接ベクトル埋め込みにエンコードします。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-__call__
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[TEIEmbeddingFunction](./TEIEmbeddingFunction-TEIEmbeddingFunction) のこの操作は、テキスト文字列のリストを受け取り、それらを直接ベクトル埋め込みにエンコードします。

TEIEmbeddingFunction の **\_\_call\_\_()** メソッドは、[encode_documents()](./TEIEmbeddingFunction-encode_documents) および [encode_queries()](./TEIEmbeddingFunction-encode_queries) と同じ機能を備えています。

## リクエスト構文\{#request-syntax}

```python
# Instance created

tei_ef = TEIEmbeddingFunction()

# __call__ method will be called
tei_ef(
    texts: List[str]
) -> List[np.array]
```

**パラメーター：**

- **texts** (*List[str]*)

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルに渡されるテキストを表します。モデルは、リスト内の各文字列の埋め込みベクトルを生成します。

**戻り値の型：**

*List[np.array]*

**戻り値：**

各要素が NumPy 配列であるリストです。

**例外：**

- **RuntimeError**

    この例外は、TEI サービスからのレスポンスに `data` キーが含まれていない場合に発生します。

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を試行した場合に、この例外が発生します。

## 例\{#example}

```python
from pymilvus.model.dense import TEIEmbeddingFunction

tei_ef = TEIEmbeddingFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI service
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

tei_ef(docs)
```
