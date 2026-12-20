---
title: "add() | Python"
slug: /python/python/EmbeddingList-add
sidebar_label: "add()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、現在の EmbeddingList インスタンスに 1 つのベクトル埋め込みを追加します。 | Python"
type: docx
token: NP6adseqQoQS2zxaxYhc1kn6n9c
sidebar_position: 1
keywords: 
  - knn
  - 画像検索
  - LLMs
  - 機械学習
  - zilliz
  - zilliz cloud
  - クラウド
  - add()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add()

この操作は、現在の **[EmbeddingList](./EmbeddingList-EmbeddingList)** インスタンスに 1 つのベクトル埋め込みを追加します。

## リクエスト構文\{#request-syntax}

```python
add(
    self,
    embedding: Union[np.ndarray, List[Any]]
)
```

**パラメーター：**

- **embedding** (*np.ndarray, List[Any]*)

    現在の **[EmbeddingList](./EmbeddingList-EmbeddingList)** インスタンスに追加するベクトル埋め込みです。

**戻り値の型：**

*[EmbeddingList](./EmbeddingList-EmbeddingList)*

**戻り値：**

メソッドチェーンに使用する、現在の **[EmbeddingList](./EmbeddingList-EmbeddingList)** インスタンス自体です。

**例外：**

- **ValueError**：

    指定されたベクトル埋め込みの次元数が既存のものと一致しない場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus.client.embedding_list import EmbeddingList

# create an empty embedding list
embeddingList = EmbeddingList()

# add multiple vector embeddings one after another
embeddingList.add([0.1, 0.2, 0.3, 0.4, 0.5])
embeddingList.add([0.5, 0.4, 0.3, 0.2, 0.1])
```
