---
title: "BulkFileType | Python"
slug: /python/python/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: Inherit
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "\"This is an enumeration that provides the following constants. | Python\" | Python"
type: docx
token: NV3Ud1M9iojhaSxZY4ec8RjgnlP
sidebar_position: 1
keywords: 
  - llm eval
  - Sparse vs Dense
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - cloud
  - BulkFileType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# BulkFileType

This is an enumeration that provides the following constants.

```python
class BulkFileType(IntEnum):
    NUMPY = 1
    NPY = 1
    JSON = 2
    JSON_RB = 2
    PARQUET = 3
    CSV = 4
    JSONL = 5
```

**Constants:**

- **NUMPY** (1)

    Sets the file type to **NumPy** (*.npy*).

- **NPY** (1)

    **Deprecated.** Use **NUMPY** instead.

    Sets the file type to **NumPy** (*.npy*).

- **JSON** (2)

    Sets the file type to **JSON** (*.json*).

- **JSON_RB** (2)

    **Deprecated.** Use **JSON** instead.

    Sets the file type to row-based **JSON** (*.json*).

- **PARQUET** (3)

    Sets the file type to [Parquet](https://parquet.apache.org/) (*.parquet*).

- **CSV** (4)

    Sets the file type to **CSV** (*.csv*).

- **JSONL** (5)

    Sets the file type to JSON Lines (*.jsonl*).

## Example\{#example}

```python
from pathlib import Path
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType

OUTPUT_PATH = "/tmp/output"

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
])

local_writer = LocalBulkWriter(
    schema=schema,
    local_path=Path(OUTPUT_PATH).joinpath('json'),
    segment_size=4*1024*1024,
    # highlight-next
    file_type=BulkFileType.PARQUET
)
```
