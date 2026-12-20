---
title: "\\_\\_call\\_\\_() | Python"
slug: /python/python/VoyageEmbeddingFunction-__call__
sidebar_label: "\\_\\_call\\_\\_()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"VoyageEmbeddingFunction のこの操作は、テキスト文字列のリストを受け取り、それらをベクトル埋め込みに直接エンコードします。 | Python\" | Python"
type: docx
token: DQFbdMhfcodFuxxhYFeccDzEnkf
sidebar_position: 4
keywords: 
  - milvus ベクトルデータベース
  - milvus データベース
  - milvus ベクトルデータベース
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - \_\_call\_\_()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# \_\_call\_\_()

[VoyageEmbeddingFunction](./VoyageEmbeddingFunction-VoyageEmbeddingFunction) のこの操作は、テキスト文字列のリストを受け取り、それらをベクトル埋め込みに直接エンコードします。

VoyageEmbeddingFunction の **\_\_call\_\_()** メソッドは、[encode_documents()](./VoyageEmbeddingFunction-encode_documents) および [encode_queries()](./VoyageEmbeddingFunction-encode_queries) と同じ機能を備えています。

## リクエスト構文\{#request-syntax}

```python
# Instance created

voyage_ef = VoyageEmbeddingFunction()

# __call__ method will be called
voyage_ef(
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

- **ImportError**

    この例外は、Voyage モジュールがインストールされていない場合にスローされます。

**例外：**

- **ValueError**

    この例外は、埋め込みオブジェクトに対してサポートされていない操作を試行した場合にスローされます。

## 例\{#example}

```python
from pymilvus.model.dense import VoyageEmbeddingFunction

voyage_ef = VoyageEmbeddingFunction(
    model_name="voyage-3-large", # Specify the model name
    api_key='YOUR_API_KEY' # Replace with your own Voyage API key
)

docs = [
    "Artificial intelligence was founded as an academic discipline in 1956.",
    "Alan Turing was the first person to conduct substantial research in AI.",
    "Born in Maida Vale, London, Turing was raised in southern England.",
]

voyage_ef(docs)

# [array([ 0.02582654, -0.00907086, -0.04604037, ..., -0.01227521,
#          0.04420955, -0.00038829]),
#  array([ 0.03844212, -0.01597065, -0.03728884, ..., -0.02118733,
#          0.03349845,  0.0065346 ]),
#  array([ 0.05143557, -0.01096631, -0.02690451, ..., -0.02416254,
#          0.07658645,  0.03064499])]
```
