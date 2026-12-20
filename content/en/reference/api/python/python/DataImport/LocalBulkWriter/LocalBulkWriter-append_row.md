---
title: "append_row() | Python"
slug: /python/python/LocalBulkWriter-append_row
sidebar_label: "append_row()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation appends records to the writer. | Python\" | Python"
type: docx
token: WCxIdVwCpoIaMUxbabWcSRCkn2g
sidebar_position: 1
keywords: 
  - vector db comparison
  - openai vector db
  - natural language processing database
  - cheap vector database
  - zilliz
  - zilliz cloud
  - cloud
  - append_row()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# append_row()

This operation appends records to the writer.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**

    Raised when the row data fails validation against the collection schema (e.g., type mismatch, missing required fields, vector dimension mismatch).

## Request Syntax\{#request-syntax}

```python
append_row(
    row: dict,
    **kwargs
)
```

**PARAMETERS:**

- **row** (*dict*)

    A dictionary representing an entity to be appended.

    The keys and their values in the dictionary should match the schema referenced in the current **[LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter)**.

## Example\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up a local bulk writer
writer = LocalBulkWriter(
    schema=schema,
    local_path="/tmp/output",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)
```

## Related methods\{#related-methods}

- [commit()](./LocalBulkWriter-commit)

