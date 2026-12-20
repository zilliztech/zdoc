---
title: "BulkFileType | Python"
slug: /python/python/DataImport-BulkFileType
sidebar_label: "BulkFileType"
beta: false
added_since: Inherit
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "这是一个提供以下常量的枚举。 | Python"
type: docx
token: NV3Ud1M9iojhaSxZY4ec8RjgnlP
sidebar_position: 1
keywords: 
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - 分层可导航小世界
  - Zilliz
  - Zilliz Cloud
  - 云
  - BulkFileType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# BulkFileType

这是一个提供以下常量的枚举。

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

**常量：**

- **NUMPY**（1）

    将文件类型设置为 **NumPy**（*.npy*）。

- **NPY**（1）

    **已弃用。**请改用 **NUMPY**。

    将文件类型设置为 **NumPy**（*.npy*）。

- **JSON**（2）

    将文件类型设置为 **JSON**（*.json*）。

- **JSON_RB**（2）

    **已弃用。**请改用 **JSON**。

    将文件类型设置为基于行的 **JSON**（*.json*）。

- **PARQUET**（3）

    将文件类型设置为 [Parquet](https://parquet.apache.org/)（*.parquet*）。

- **CSV**（4）

    将文件类型设置为 **CSV**（*.csv*）。

- **JSONL**（5）

    将文件类型设置为 JSON Lines（*.jsonl*）。

## 示例\{#example}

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
