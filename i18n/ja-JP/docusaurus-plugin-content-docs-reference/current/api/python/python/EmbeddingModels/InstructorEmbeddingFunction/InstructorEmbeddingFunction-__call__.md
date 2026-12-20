---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/InstructorEmbeddingFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"InstructorEmbeddingFunction のこの操作は、テキスト文字列のリストを受け取り、それらをベクトル埋め込みに直接エンコードします。 | Python\" | Python"
type: docx
token: VmAIdW9J2oH6iWxDh2PcJYfRnne
sidebar_position: 4
keywords: 
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - zilliz
  - zilliz cloud
  - クラウド
  - \_\_call\_\_()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[InstructorEmbeddingFunction](./InstructorEmbeddingFunction-InstructorEmbeddingFunction) のこの操作は、テキスト文字列のリストを受け取り、それらをベクトル埋め込みに直接エンコードします。

InstructorEmbeddingFunction の **\_\_call\_\_()** メソッドは、[encode_documents()](./InstructorEmbeddingFunction-encode_documents) および [encode_queries()](./InstructorEmbeddingFunction-encode_queries) と同じ機能を備えています。

## リクエスト構文\{#request-syntax}

```python
# Instance created

ef = InstructorEmbeddingFunction()

# __call__ method will be called
ef(
    texts: List[str]
) -> List[np.array]
```

**パラメーター：**

- **texts** (*List[str]*)

    文字列値のリストです。各文字列は、エンコードのために埋め込みモデルへ渡されるテキストを表します。モデルは、リスト内の各文字列に対して埋め込みベクトルを生成します。

**戻り値の型：**

*List[np.array]*

**戻り値：**

各要素が NumPy 配列であるリストです。

**例外：**

*None*

**例外：**

- **ValueError**

    この例外は、埋め込みオブジェクトに対してサポートされていない操作を試行した場合にスローされます。

## 例\{#example}

```python
from pymilvus.model.dense import InstructorEmbeddingFunction

ef = InstructorEmbeddingFunction(
    model_name="hkunlp/instructor-xl", # Defaults to \`hkunlp/instructor-xl\`
    query_instruction="Represent the question for retrieval:",
    doc_instruction="Represent the document for retrieval:"
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

ef(docs)

# [array([ 1.08575663e-02,  3.87877878e-03,  3.18090729e-02, -8.12458917e-02,
#        -4.68971021e-02, -5.85585833e-02, -5.95418774e-02, -8.55880603e-03,
#        -5.54775111e-02, -6.08020350e-02,  1.76202394e-02,  1.06648318e-02,
#        -5.89960292e-02, -7.46861771e-02,  6.60329172e-03, -4.25189249e-02,
#        ...
#        -1.26921125e-02,  3.01475357e-02,  8.25323071e-03, -1.88470203e-02,
#        6.04814291e-03, -2.81618331e-02,  5.91602828e-03,  7.13866428e-02],
#        dtype=float32)]
```
