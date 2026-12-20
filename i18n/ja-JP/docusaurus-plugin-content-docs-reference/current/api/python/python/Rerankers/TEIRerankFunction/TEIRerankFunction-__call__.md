---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/TEIRerankFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "TEIRerankFunction のこの操作は、クエリ文字列とドキュメント文字列を受け取り、スコアでランク付けされた上位 k 件のドキュメントを含む `RerankResult` オブジェクトのリストを返します。 | Python"
type: origin
token: shared-TEIRerankFunction-__call__
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[TEIRerankFunction](./TEIRerankFunction-TEIRerankFunction) のこの操作は、クエリ文字列とドキュメント文字列を受け取り、スコアでランク付けされた上位 k 件のドキュメントを含む `RerankResult` オブジェクトのリストを返します。

## リクエスト構文\{#request-syntax}

```python
# Instance created
tei_rf = TEIRerankFunction()

# __call__ method will be called
tei_rf(
    query: str,
    documents: List[str],
    top_k: int = 5
) -> List[RerankResult]
```

**パラメーター：**

- `query`（*string*）

    ランク付けに使用するクエリ文字列です。

- `documents`（*List[str]*）

    指定されたクエリに対してランク付けされるドキュメント文字列のリストです。

- `top_k`（*int*）

    返す上位ドキュメントの最大数です。デフォルトは **5** です。

**戻り値の型：**

*List[RerankResult]*

**戻り値：**

`RerankResult` オブジェクトのリストです。

```python
├── RerankResult
|    └── text
|    └── score
|    └── index
```

各 `RerankResult` オブジェクトには、次の項目が含まれます。

- `text`：一致したドキュメントのテキストです。

- `score`：リランキングモデルによってそのドキュメントに割り当てられたスコアです。

- `index`：元のドキュメントリストにおけるそのドキュメントのインデックスです。

**例外：**

- **RuntimeError**

    この例外は、TEI サービスからのレスポンスにエラーが含まれている場合にスローされます。

## 例\{#example}

```python
from pymilvus.model.reranker import TEIRerankFunction

# Define the rerank function
tei_rf = TEIRerankFunction(
    api_url="http://localhost:8080", # Replace with the URL of your TEI reranking service
)

query = "What event in 1956 marked the official birth of artificial intelligence as a discipline?"

documents = [
    "In 1950, Alan Turing published his seminal paper, 'Computing Machinery and Intelligence,' proposing the Turing Test as a criterion of intelligence, a foundational concept in the philosophy and development of artificial intelligence.",
    "The Dartmouth Conference in 1956 is considered the birthplace of artificial intelligence as a field; here, John McCarthy and others coined the term 'artificial intelligence' and laid out its basic goals.",
    "In 1951, British mathematician and computer scientist Alan Turing also developed the first program designed to play chess, demonstrating an early example of AI in game strategy.",
    "The invention of the Logic Theorist by Allen Newell, Herbert A. Simon, and Cliff Shaw in 1955 marked the creation of the first true AI program, which was capable of solving logic problems, akin to proving mathematical theorems."
]

tei_rf(query, documents)
```
