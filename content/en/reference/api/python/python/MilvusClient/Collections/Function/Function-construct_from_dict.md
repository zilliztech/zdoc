---
title: "construct_from_dict() | Python"
slug: /python/python/Function-construct_from_dict
sidebar_label: "construct_from_dict()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"This operation constructs a `Function` object from a dictionary representation. | Python"
type: docx
token: I0EbdzommoeSo7xQSeXcRXeanfg
sidebar_position: 2
keywords: 
  - what are vector databases
  - vector databases comparison
  - Faiss
  - Video search
  - zilliz
  - zilliz cloud
  - cloud
  - construct_from_dict()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# construct_from_dict()

This operation constructs a `Function` object from a dictionary representation.

## Request Syntax\{#request-syntax}

```python
construct_from_dict(
    raw: dict
)
```

**PARAMETERS:**

- `raw` (*dict*)

    A dictionary containing the raw data to construct the collection schema.

**RETURN TYPE:**

*[Function](./Function-Function)*

**RETURNS:**

A `Function` object.

**EXCEPTIONS:**

- `MilvusException`

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import Function, FunctionType

function_dict = {  
    "name": "bm25",  
    "type": FunctionType.BM25,  
    "input_field_names": ["text"],  
    "output_field_names": ["score"],  
    "description": "BM25 text search function",  
    "params": {},  
}  

function = Function.construct_from_dict(function_dict)  

print(function)
```

