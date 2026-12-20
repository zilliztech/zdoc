---
title: "add() | Python"
slug: /python/python/EmbeddingList-add
sidebar_label: "add()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation adds a single vector embedding to the current EmbeddingList instance. | Python"
type: docx
token: NP6adseqQoQS2zxaxYhc1kn6n9c
sidebar_position: 1
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - add()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add()

This operation adds a single vector embedding to the current **[EmbeddingList](./EmbeddingList-EmbeddingList)** instance.

## Request Syntax\{#request-syntax}

```python
add(
    self,
    embedding: Union[np.ndarray, List[Any]]
)
```

**PARAMETERS:**

- **embedding** (*np.ndarray, List[Any]*)

    The vector embedding that is to be added to the current **[EmbeddingList](./EmbeddingList-EmbeddingList)** instance.

**RETURN TYPE:**

*[EmbeddingList](./EmbeddingList-EmbeddingList)*

**RETURNS:**

The current **[EmbeddingList](./EmbeddingList-EmbeddingList)** instance itself for method chaining

**EXCEPTIONS:**

- **ValueError**:

    This exception will be raised if the provided vector embedding does not match the existing ones in dimensionality.

## Example\{#example}

```python
from pymilvus.client.embedding_list import EmbeddingList

# create an empty embedding list
embeddingList = EmbeddingList()

# add multiple vector embeddings one after another
embeddingList.add([0.1, 0.2, 0.3, 0.4, 0.5])
embeddingList.add([0.5, 0.4, 0.3, 0.2, 0.1])
```
