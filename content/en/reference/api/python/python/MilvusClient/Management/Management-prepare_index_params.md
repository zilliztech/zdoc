---
title: "prepare_index_params() | Python"
slug: /python/python/Management-prepare_index_params
sidebar_label: "prepare_index_params()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation prepares index parameters to build indexes for a specific collection. | Python"
type: docx
token: CAzpdAw3wo4ZqrxhjTLcEGBBn1S
sidebar_position: 11
keywords: 
  - milvus database
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - prepare_index_params()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# prepare_index_params()

This operation prepares index parameters to build indexes for a specific collection.

## Request Syntax\{#request-syntax}

```python
pymilvus.MilvusClient.prepare_index_params(field_name: str = "") -> IndexParams
```

**PARAMETERS:**

- **field_name** (*str*)
Default: `""`
The name of the field on which to build the index. When omitted, you add the field name later through the returned `IndexParams.add_index()`.

**RETURN TYPE:**

*IndexParams*

**RETURNS:**

An **IndexParams** contains a list of **IndexParam** objects.

- **IndexParams**

    A list of **IndexParam** objects.

```text
    ├── IndexParams 
    │       └── add_index()
```

    It offers the **[add_index()](./Management-add_index)** method to add indexes to the list.

**EXCEPTIONS:**

None

## Example\{#example}

```python
from pymilvus import MilvusClient

index_params = MilvusClient.prepare_index_params()
```

- [add_index()](./Management-add_index)

- [create_index()](./Management-create_index)

- [describe_index()](./Management-describe_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

