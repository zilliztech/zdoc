---
title: "clear() | Python"
slug: /python/python/EmbeddingList-clear
sidebar_label: "clear()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation clears the vector embeddings from the current EmbeddingList instance. | Python"
type: docx
token: DCf4dDSyMoclYrxrZoCcyqrrnhg
sidebar_position: 3
keywords: 
  - cheap vector database
  - Managed vector database
  - Pinecone vector database
  - Audio search
  - zilliz
  - zilliz cloud
  - cloud
  - clear()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# clear()

This operation clears the vector embeddings from the current **[EmbeddingList](./EmbeddingList-EmbeddingList)** instance.

## Request Syntax\{#request-syntax}

```python
clear()
```

**RETURN TYPE:**

*[EmbeddingList](./EmbeddingList-EmbeddingList)*

**RETURNS:**

An empty **[EmbeddingList](./EmbeddingList-EmbeddingList)** instance.

## Example\{#example}

```python
from pymilvus.client.embedding_list import EmbeddingList

# create an empty embedding list
embeddingList = EmbeddingList()

# add multiple vector embeddings in a batch
embeddingList.add_batch(
    embeddings=[[0.1, 0.2, 0.3, 0.4, 0.5], [0.5, 0.4, 0.3, 0.2, 0.1]]
)

# clear the vector embeddings from the instance
embeddingList.clear()
```
