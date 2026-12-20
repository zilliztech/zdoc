---
title: "CohereRerankFunction | Python"
slug: /python/python/CohereRerankFunction-CohereRerankFunction
sidebar_label: "CohereRerankFunction"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"CohereRerankFunction is a class in milvusmodel that takes a query and document as input and directly returns a similarity score instead of embeddings. This functionality uses the underlying Cohere reranking model. | Python\" | Python"
type: docx
token: GAWOdft83oZPvHxtxzZcjrQunGg
sidebar_position: 1
keywords: 
  - rag vector database
  - what is vector db
  - what are vector databases
  - vector databases comparison
  - zilliz
  - zilliz cloud
  - cloud
  - CohereRerankFunction
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# CohereRerankFunction

**CohereRerankFunction** is a class in [milvus_model](https://github.com/milvus-io/milvus-model) that takes a query and document as input and directly returns a similarity score instead of embeddings. This functionality uses the underlying Cohere reranking model.

```python
pymilvus.model.reranker.CohereRerankFunction
```

## Constructor\{#constructor}

Constructs a CohereRerankFunction for common use cases.

```python
CohereRerankFunction(
    model_name: str = "rerank-english-v3.0",
    api_key: Optional[str] = None,
    return_documents: bool = True,
    **kwargs
)
```

**PARAMETERS:**

- **model_name** (*string*)

    The name of the model to use. You can specify any of the available Cohere reranker model names, for example, `rerank-english-v3.0`, `rerank-multilingual-v3.0`, etc. If you leave this parameter unspecified, `rerank-english-v3.0` will be used. For a list of available models, refer to [Rerank](https://docs.cohere.com/docs/rerank-2).

- **api_key** (*string*)

    The API key for accessing the Cohere API. For information on how to create an API key, refer to [Cohere dashboard](https://dashboard.cohere.com/api-keys).

- **return_documents** (*bool*)

    Whether to include the original document text in each returned `RerankResult`. Defaults to **True**.

- **kwargs**

    Allows additional keyword arguments to be passed to the reranking API. For more information, refer to [Rerank](https://docs.cohere.com/reference/rerank).

## Example\{#example}

```python
from pymilvus.model.reranker import CohereRerankFunction

# Define the rerank function
cohere_rf = CohereRerankFunction(
    model_name="rerank-english-v3.0",  # Specify the model name. Defaults to \`rerank-english-v3.0\`.
    api_key=COHERE_API_KEY # Replace with your Cohere API key
)
```
