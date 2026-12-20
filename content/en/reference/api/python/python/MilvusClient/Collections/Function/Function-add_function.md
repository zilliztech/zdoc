---
title: "add_function() | Python"
slug: /python/python/Function-add_function
sidebar_label: "add_function()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation adds a function to convert raw data into vector representations. | Python"
type: docx
token: Mzq0dJGdSo4PBBxO3QLcjtjPnxf
sidebar_position: 1
keywords: 
  - natural language processing database
  - cheap vector database
  - Managed vector database
  - Pinecone vector database
  - zilliz
  - zilliz cloud
  - cloud
  - add_function()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_function()

This operation adds a function to convert raw data into vector representations.

## Request Syntax\{#request-syntax}

```python
add_function(
   function: Function
)
```

**PARAMETERS:**

- `function` (*[Function](./Function-Function)*)

    **[REQUIRED]**

    An instance of the `Function` class that converts data into vector embeddings. This function will be added to the schema of a collection.

**RETURN TYPE:**

*[CollectionSchema](./CollectionSchema-CollectionSchema)*

**RETURNS:**

A `CollectionSchema` object

**EXCEPTIONS:**

- `FunctionIncorrectType`

    This exception will be raised when the `function` parameter is of the incorrect type.

## Example\{#example}

```python
from pymilvus import MilvusClient, Function, FunctionType

schema = MilvusClient.create_schema()

bm25_function = Function(
    name="bm25_fn",
    input_field_names=["document_content"],
    output_field_names="sparse_vector",
    function_type=FunctionType.BM25,
)

schema.add_function(bm25_function)
```

