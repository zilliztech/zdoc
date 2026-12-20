---
title: "add_batch() | Python"
slug: /python/python/EmbeddingList-add_batch
sidebar_label: "add_batch()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、現在の EmbeddingList インスタンスに複数のベクトル埋め込みを追加します。 | Python"
type: docx
token: PSbXd6sMGoLK6Ix6BRpciHQEnVb
sidebar_position: 2
keywords: 
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - zilliz
  - zilliz cloud
  - クラウド
  - add_batch()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_batch()

この操作は、現在の **[EmbeddingList](./EmbeddingList-EmbeddingList)** インスタンスに複数のベクトル埋め込みを追加します。

## リクエスト構文\{#request-syntax}

```python
add_batch(
    self,
    embedding: Union[List[np.ndarray], np.ndarray]
)
```

**パラメーター：**

- **embeddings** (*List[np.ndarray], np.ndarray*)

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

# add multiple vector embeddings in a batch
embeddingList.add_batch(
    embeddings=[[0.1, 0.2, 0.3, 0.4, 0.5], [0.5, 0.4, 0.3, 0.2, 0.1]]
)
```

