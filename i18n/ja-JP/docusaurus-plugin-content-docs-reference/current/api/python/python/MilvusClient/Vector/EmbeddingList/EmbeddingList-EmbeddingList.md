---
title: "EmbeddingList | Python"
slug: /python/python/EmbeddingList-EmbeddingList
sidebar_label: "EmbeddingList"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"EmbeddingList インスタンスは、ベクトル埋め込みのリストを表します。EmbeddingList インスタンスを使用して、Array of Structs フィールド内のベクトルフィールドに対する検索でクエリベクトルを構築できます。 | Python"
type: docx
token: UFBPdaaIloEeBexOxG3c6WMZnLe
sidebar_position: 4
keywords: 
  - IVF
  - knn
  - 画像検索
  - LLMs
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - EmbeddingList
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# EmbeddingList

**EmbeddingList** インスタンスは、ベクトル埋め込みのリストを表します。**EmbeddingList** インスタンスを使用して、Array of Structs フィールド内のベクトルフィールドに対する検索でクエリベクトルを構築できます。

```python
class pymilvus.EmbeddingList
```

## コンストラクター\{#constructor}

空の埋め込みリスト、または指定されたベクトル埋め込みのリストを構築します。

```python
EmbeddingList(
    embeddings: Optional[Union[np.ndarray, List[np.ndarray]],
    dim: Optional[int],
    dtype: Optional[Union[np.dtype, str, DataType]]
)
```

**パラメーター：**

- **embeddings** (*np.ndarray, List[np.ndarray*)

    ベクトル埋め込みのリストです。次のいずれかの型になります：

    - 形状が **(n, dim)** の **np.ndarray** で、複数のベクトル埋め込みのリストを表します。

    - 形状が **(dim,)** の **np.ndarray** で、単一のベクトル埋め込みを表します。

    - **List[np.ndarray]** で、ベクトル埋め込みの配列のリストを表します。

- **dim** (*int*)

    **embedding** パラメーターで指定されたベクトル埋め込みの次元数です。検証目的で使用します。

    指定した場合、指定されたすべてのベクトル埋め込みは、この次元数の制限に従う必要があります。

- **dtype** (*np.dtype, str, [DataType](./Collections-DataType)*)

    - `np.float32`、`np.float16`、`np.unit8` などの **np.dtype** です。

    - `'float32'`、`'float16'`、`'uint8'` などの **文字列**です。

    - `DataType.FLOAT_VECTOR`、`DataType.FLOAT16_VECTOR`、`DataType.BFLOAT16_VECTOR`、`DataType.INT8_VECTOR`、`DataType.BINARY_VECTOR` などの **[DataType](./Collections-DataType)** です。

**戻り値の型：**

*EmbeddingList*

**戻り値：**

**EmbeddingList** インスタンスです。

## 例\{#example}

```python
import numpy as np
from pymilvus.client.embedding_list import EmbeddingList

# create an empty embedding list
embeddingList1 = EmbeddingList()

# create an embedding list with a single vector embedding of 5 dimensions
embeddingList2 = EmbeddingList(
    embeddings=np.array([0.1, 0.2, 0.3, 0.4, 0.5]),
    dim=5
)

# create an embedding list with two vector embeddings, each having five dimensions
embeddingList3 = EmbeddingList(
    embeddings= [[0.1, 0.2, 0.3, 0.4, 0.5], [0.5, 0.4, 0.3, 0.2, 0.1]],
    dim=5
)
```

