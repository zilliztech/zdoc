---
title: "FunctionType | Python"
slug: /python/python/Collections-FunctionType
sidebar_label: "FunctionType"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"これは、以下の定数を提供する列挙型です。 | Python"
type: docx
token: IU0idURLBoJNlZxgkiUcQaOYnIf
sidebar_position: 19
keywords: 
  - LLM 評価
  - スパースと高密度
  - 高密度ベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - クラウド
  - FunctionType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FunctionType

これは、以下の定数を提供する列挙型です。

```python
class FunctionType(IntEnum):
    UNKNOWN = 0
    BM25 = 1
    TEXTEMBEDDING = 2
    RERANK = 3
    MINHASH = 4
```

**定数：**

- **BM25**（1）

    関数タイプを BM25 に設定します。これは、Milvus が指定された VARCHAR または TEXT フィールドのスパース埋め込みを生成するために BM25 アルゴリズムを使用することを示します。

- **TEXTEMBEDDING**（2）

    関数タイプを TEXTEMBEDDING に設定します。これは、Milvus が外部モデルプロバイダーを自動的に呼び出して、VARCHAR または TEXT フィールドの生のテキストデータをベクトル埋め込みに変換することを示します。

- **RERANK**（3）

    関数タイプを **RERANK** に設定します。これは、Milvus が検索パフォーマンスを向上させるためにランカーを使用して候補を再ランク付けすることを示します。

- **MINHASH**（4）

    関数タイプを **MINHASH** に設定します。これは、Milvus が MinHash アルゴリズムを使用して、指定された VARCHAR または TEXT フィールドのバイナリベクトル埋め込みを生成することを示します。

## 例\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a BM25 function that generates sparse embeddings from a text field
bm25_function = Function(
    name="bm25",
    function_type=FunctionType.BM25,
    input_field_names=["text"],
    output_field_names=["sparse_vector"],
)
```
