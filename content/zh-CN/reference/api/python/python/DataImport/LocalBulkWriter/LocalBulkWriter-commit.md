---
title: "commit() | Python"
slug: /python/python/LocalBulkWriter-commit
sidebar_label: "commit()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会提交已追加的数据。 | Python"
type: docx
token: EtBDdoGaFo3bOExKxCHcKgpenib
sidebar_position: 2
keywords: 
  - 什么是非结构化数据
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - commit()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# commit()

此操作会提交已追加的数据。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当刷新或上传操作失败时抛出。

## 请求语法\{#request-syntax}

```python
pymilvus.LocalBulkWriter.commit(
    **kwargs
)
```

**参数：**

- **kwargs**

    - **_async** （*bool*）

        是否异步刷新缓冲区。

        如果设置为 **True**，刷新操作会在后台线程中运行，该方法会立即返回。如果设置为 **False**（默认），该方法会阻塞，直到刷新完成。

    - **call_back** （function）

        此操作完成后要调用的回调函数。

        该值默认为 **None**，表示没有要调用的回调。使用此参数可添加提交后的操作。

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

# Commit the appended data
def callback():
    print("Commit completes")

writer.commit(call_back=callback)
```

## 相关方法\{#related-methods}

- [append_row()](./LocalBulkWriter-append_row)
