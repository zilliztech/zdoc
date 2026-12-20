---
title: "BulkFileType | Python"
slug: /python/python/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: Inherit
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "\"以下の定数を提供する列挙型です。 | Python\" | Python"
type: docx
token: NV3Ud1M9iojhaSxZY4ec8RjgnlP
sidebar_position: 1
keywords: 
  - llm eval
  - Sparse vs Dense
  - Dense ベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - zilliz cloud
  - cloud
  - BulkFileType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# BulkFileType

以下の定数を提供する列挙型です。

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

**定数：**

- **NUMPY** (1)

    ファイルタイプを **NumPy** (*.npy*) に設定します。

- **NPY** (1)

    **非推奨。** 代わりに **NUMPY** を使用してください。

    ファイルタイプを **NumPy** (*.npy*) に設定します。

- **JSON** (2)

    ファイルタイプを **JSON**（*.json*）に設定します。

- **JSON_RB** (2)

    **非推奨。** 代わりに **JSON** を使用してください。

    ファイルタイプを行ベースの **JSON**（*.json*）に設定します。

- **PARQUET** (3)

    ファイルタイプを [Parquet](https://parquet.apache.org/) (*.parquet*) に設定します。

- **CSV** (4)

    ファイルタイプを **CSV** (*.csv*) に設定します。

- **JSONL** (5)

    ファイルタイプを JSON Lines（*.jsonl*）に設定します。

## 例\{#example}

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
