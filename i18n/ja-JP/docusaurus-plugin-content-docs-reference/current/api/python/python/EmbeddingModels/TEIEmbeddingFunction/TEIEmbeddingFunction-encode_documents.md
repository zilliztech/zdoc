---
title: "encode_documents() | Python"
slug: /python/python/TEIEmbeddingFunction-encode_documents
sidebar_label: "encode_documents()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、ドキュメントを受け取り、ベクトル埋め込みにエンコードします。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-encode_documents
displayed_sidebar: pythonSidebar

---

# encode_documents()

この操作は、ドキュメントを受け取り、ベクトル埋め込みにエンコードします。

## リクエスト構文\{#request-syntax}

```python
encode_documents(
    documents: List[str], 
) -> List[np.array]
```

**パラメーター：**

- **documents**（*List[str]*）

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルに渡されるドキュメントを表します。モデルは、リスト内の各文字列の埋め込みベクトルを生成します。

**戻り値の型：**

*List[np.array]*

**戻り値：**

各要素が NumPy 配列であるリストです。

**例外：**

- **RuntimeError**

    TEI サービスの応答に `data` キーが含まれていない場合、この例外がスローされます。

**例外：**

- **ValueError**

    埋め込みオブジェクトでサポートされていない操作を実行しようとした場合、この例外がスローされます。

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

docs_embeddings = tei_ef.encode_documents(docs)

# Print embeddings
print("Embeddings:", docs_embeddings)
# Print dimension and shape of embeddings
print("Dim:", tei_ef.dim, docs_embeddings[0].shape)
```
