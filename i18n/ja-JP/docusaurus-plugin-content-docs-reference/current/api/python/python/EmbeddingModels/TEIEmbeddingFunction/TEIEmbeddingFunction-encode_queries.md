---
title: "encode_queries() | Python"
slug: /python/python/TEIEmbeddingFunction-encode_queries
sidebar_label: "encode_queries()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、クエリを受け取り、ベクトル埋め込みにエンコードします。 | Python"
type: origin
token: shared-TEIEmbeddingFunction-encode_queries
displayed_sidebar: pythonSidebar

---

# encode_queries()

この操作は、クエリを受け取り、ベクトル埋め込みにエンコードします。

## リクエスト構文\{#request-syntax}

```python
encode_queries(
    queries: List[str], 
) -> List[np.array]
```

**パラメーター：**

- **queries**（*List[str]*）

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルに渡されるクエリを表します。モデルは、リスト内の各文字列に対して埋め込みベクトルを生成します。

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

queries = [
    "What event in 1956 marked the official birth of artificial intelligence as a discipline?",
]

query_embeddings = tei_ef.encode_queries(queries)

# Print embeddings
print("Embeddings:", query_embeddings)
# Print dimension and shape of embeddings
print("Dim:", tei_ef.dim, query_embeddings[0].shape)
```
