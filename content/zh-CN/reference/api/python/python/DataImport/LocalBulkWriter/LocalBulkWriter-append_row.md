---
title: "append_row() | Python"
slug: /python/python/LocalBulkWriter-append_row
sidebar_label: "append_row()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会向写入器追加记录。 | Python"
type: docx
token: WCxIdVwCpoIaMUxbabWcSRCkn2g
sidebar_position: 1
keywords: 
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - 低成本向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - append_row()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# append_row()

此操作会向写入器追加记录。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当行数据未通过 Collection Schema 校验时抛出（例如类型不匹配、缺少必填字段和向量维度不匹配）。

## 请求语法\{#request-syntax}

```python
append_row(
    row: dict,
    **kwargs
)
```

**参数：**

- **row**（*dict*）

    表示要追加的 Entity 的字典。

    字典中的键及其值应与当前 **[LocalBulkWriter](./LocalBulkWriter-LocalBulkWriter)** 引用的 Schema 匹配。

## 示例\{#example}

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

## 相关方法\{#related-methods}

- [commit()](./LocalBulkWriter-commit)
