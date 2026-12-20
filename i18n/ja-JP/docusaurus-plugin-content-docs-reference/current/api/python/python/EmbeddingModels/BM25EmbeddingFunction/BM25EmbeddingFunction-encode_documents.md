---
title: "encode_documents() | Python"
slug: /python/python/BM25EmbeddingFunction-encode_documents
sidebar_label: "encode_documents()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作はドキュメントを受け取り、ベクトル埋め込みにエンコードします。 | Python"
type: origin
token: shared-BM25EmbeddingFunction-encode_documents
displayed_sidebar: pythonSidebar

---

# encode_documents()

この操作はドキュメントを受け取り、ベクトル埋め込みにエンコードします。

**[BM25EmbeddingFunction](./BM25EmbeddingFunction-BM25EmbeddingFunction)** を使用する場合、**encoding_queries()** と **encoding_documents()** の操作は数学的に相互に置き換えられないことに注意してください。そのため、**__call__()** は実装されていません。

## リクエスト構文\{#request-syntax}

```python
encode_documents(
    documents: List[str], 
) -> csr_array
```

**パラメーター：**

- **documents** (*List[str]*)

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルへ渡されるドキュメントを表します。モデルは、リスト内の各文字列に対して埋め込みベクトルを生成します。

**戻り値の型：**

*csr_array*

**戻り値：**

ドキュメント埋め込みの表現に一般的に使用されるスパース行列形式である、[scipy.sparse.csr_array](https://docs.scipy.org/doc/scipy/reference/generated/scipy.sparse.csr_array.html) データ構造です。

**例外：**

- **ValueError**

    埋め込みオブジェクトに対してサポートされていない操作を実行しようとした場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus.model.sparse.bm25.tokenizers import build_default_analyzer
from pymilvus.model.sparse import BM25EmbeddingFunction

# there are some built-in analyzers for several languages, now we use 'en' for English.
analyzer = build_default_analyzer(language="en")

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

bm25_ef = BM25EmbeddingFunction(analyzer)

# Fit the model on the corpus to get the statstics of the docs.
bm25_ef.fit(docs)

# Create embeddings for the documents
docs_embeddings = bm25_ef.encode_documents(docs)

# Print embeddings
print("Embeddings:", docs_embeddings)
# Since the output embeddings are in a 2D csr_array format, we convert them to a list for easier manipulation.
print("Sparse dim:", bm25_ef.dim, list(docs_embeddings)[0].shape)

# Embeddings:   (0, 0)  1.0208816705336425
#   (0, 1)  1.0208816705336425
#   (0, 3)  1.0208816705336425
#   (0, 5)  1.0208816705336425
#   (1, 0)  0.9606986899563318
#   (1, 1)  0.9606986899563318
#   (1, 6)  0.9606986899563318
#   (1, 7)  0.9606986899563318
#   (1, 10) 0.9606986899563318
#   (1, 12) 0.9606986899563318
#   (2, 7)  0.9072164948453608
#   (2, 15) 0.9072164948453608
#   (2, 16) 0.9072164948453608
#   (2, 17) 0.9072164948453608
#   (2, 19) 0.9072164948453608
#   (2, 20) 0.9072164948453608
#   (3, 0)  1.0891089108910892
#   (3, 1)  1.0891089108910892
#   (3, 5)  1.0891089108910892
#   (4, 7)  0.9606986899563318
#   (4, 15) 0.9606986899563318
#   (4, 16) 0.9606986899563318
#   (4, 17) 0.9606986899563318
#   (4, 20) 0.9606986899563318
# Sparse dim: 21 (1, 21)
```
