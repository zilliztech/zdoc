---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/JinaRerankFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "JinaRerankFunction のこの操作は、クエリ文字列とドキュメント文字列を受け取り、スコア順にランク付けされた上位 k 件のドキュメントを含む `RerankResult` オブジェクトのリストを返します。 | Python"
type: docx
token: R3gEdUOSfo6JzMxwUsTcevNHn9g
sidebar_position: 2
keywords: 
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - \_\_call\_\_()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[JinaRerankFunction](./JinaRerankFunction-JinaRerankFunction) のこの操作は、クエリ文字列とドキュメント文字列を受け取り、スコア順にランク付けされた上位 k 件のドキュメントを含む `RerankResult` オブジェクトのリストを返します。

## リクエスト構文\{#request-syntax}

```python
# Instance created
jina_rf = JinaRerankFunction()

# __call__ method will be called
jina_rf(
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

    返すドキュメントのうち、上位にランク付けされたものの最大数です。デフォルトは **5** です。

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

各 `RerankResult` オブジェクトには、以下の内容が含まれます。

- `text`：一致したドキュメントのテキストです。

- `score`：リランキングモデルによってそのドキュメントに割り当てられたスコアです。

- `index`：元のドキュメントリスト内でのそのドキュメントのインデックスです。

**例外：**

- **RuntimeError**

    Jina API からのレスポンスに `results` キーが含まれていない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus.model.reranker import JinaRerankFunction

jina_rf = JinaRerankFunction(
    model_name="jina-reranker-v2-base-multilingual", # Specify the model name. Defaults to \`jina-reranker-v2-base-multilingual\`.
    api_key="YOUR_JINAAI_API_KEY"
)

query = "What event in 1956 marked the official birth of artificial intelligence as a discipline?"

documents = [
    "In 1950, Alan Turing published his seminal paper, 'Computing Machinery and Intelligence,' proposing the Turing Test as a criterion of intelligence, a foundational concept in the philosophy and development of artificial intelligence.",
    "The Dartmouth Conference in 1956 is considered the birthplace of artificial intelligence as a field; here, John McCarthy and others coined the term 'artificial intelligence' and laid out its basic goals.",
    "In 1951, British mathematician and computer scientist Alan Turing also developed the first program designed to play chess, demonstrating an early example of AI in game strategy.",
    "The invention of the Logic Theorist by Allen Newell, Herbert A. Simon, and Cliff Shaw in 1955 marked the creation of the first true AI program, which was capable of solving logic problems, akin to proving mathematical theorems."
]

jina_rf(query, documents)

# [RerankResult(text="The Dartmouth Conference in 1956 is considered the birthplace of artificial intelligence as a field; here, John McCarthy and others coined the term 'artificial intelligence' and laid out its basic goals.", score=0.9370958209037781, index=1),
#  RerankResult(text='The invention of the Logic Theorist by Allen Newell, Herbert A. Simon, and Cliff Shaw in 1955 marked the creation of the first true AI program, which was capable of solving logic problems, akin to proving mathematical theorems.', score=0.35420963168144226, index=3),
#  RerankResult(text="In 1950, Alan Turing published his seminal paper, 'Computing Machinery and Intelligence,' proposing the Turing Test as a criterion of intelligence, a foundational concept in the philosophy and development of artificial intelligence.", score=0.3498658835887909, index=0),
#  RerankResult(text='In 1951, British mathematician and computer scientist Alan Turing also developed the first program designed to play chess, demonstrating an early example of AI in game strategy.', score=0.2728956639766693, index=2)]
```
