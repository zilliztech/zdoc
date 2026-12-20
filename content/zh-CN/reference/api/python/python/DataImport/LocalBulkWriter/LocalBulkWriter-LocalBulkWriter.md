---
title: "LocalBulkWriter | Python"
slug: /python/python/LocalBulkWriter-LocalBulkWriter
sidebar_label: "LocalBulkWriter"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "LocalBulkWriter 实例会在本地将您的原始数据重写为 Zilliz Cloud 可识别的格式。 | Python"
type: docx
token: RcvXdmCVBog9M8xNyUFcwefnneh
sidebar_position: 3
keywords: 
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - 云
  - LocalBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# LocalBulkWriter

LocalBulkWriter 实例会在本地将您的原始数据重写为 Milvus 可识别的格式。

```python
class pymilvus.LocalBulkWriter
```

## 构造函数\{#constructor}

根据 Schema、输出路径、Segment 大小和文件类型构造 LocalBulkWriter 对象。

<Admonition type="info" icon="📘" title="Notes">

**LocalBulkWriter** 对象旨在在本地将您的原始数据重写为 Milvus 可识别的格式。

</Admonition>

```python
from pymilvus import CollectionSchema
from pymilvus.bulk_writer import LocalBulkWriter, BulkFileType

writer = LocalBulkWriter(
    schema=CollectionSchema(),
    local_path="string",
    chunk_size=512*1024*1024,
    file_type=BulkFileType.PARQUET
)
```

**参数：**

- **schema** （*[CollectionSchema](./CollectionSchema-CollectionSchema)*） -

    **[必需]**

    目标 Collection 的 Schema，重写后的数据将导入到该 Collection 中。

- **local_path** （*str*） -

    **[必需]**

    用于存放重写后数据的目录路径。

- **chunk_size** （*int*） -

    文件 Segment 的最大大小。

    在重写您的原始数据时，Milvus 会将您的原始数据拆分为多个 Segment。

    该值默认为 **134,217,728** 字节，即 **128** MB。

    <Admonition type="info" icon="📘" title="Notes">
    
    **BulkWriter** 将您的数据划分为 Segment 的方式因目标文件类型而异。
    
    如果生成的文件超过指定的 Segment 大小，**BulkWriter** 会创建多个文件，并按序号为其命名，每个文件的大小均不超过该 Segment 大小。

    </Admonition>

- **file_type** （*[BulkFileType](./DataImport-BulkFileType)*） -

    输出文件的类型。

    该值默认为 **BulkFileType.PARQUET**。

    可选值为 **BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV** 和 **BulkFileType.JSONL**。

- **config** （*dict*） -

    用于指定处理 CSV 文件时可选配置的字典。仅当 **file_type** 设置为 **BulkFileType.CSV** 时，此参数可用。示例配置如下：

    ```python
    config={
        "sep": "\t",
        "nullkey": "NULL"
    }
    ```

    - **sep** （*string*） -

        CSV 文件的分隔符。该值必须是长度为 1 的字符串，默认为 `","`。不允许使用以下字符串：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey** （*string*） -

        表示空值的特殊字符串。该值默认为空字符串：`""`。

**返回类型：**

*LocalBulkWriter*

**返回：**

**LocalBulkWriter** 对象。

**异常：**

- **SchemaNotReadyException**

    当提供的 Schema 无效时，将引发此异常。

## 属性\{#properties}

- **uuid** （*str*） -

    随机生成的 UUID，用于命名输出文件或目录，支持 JSON、Parquet 和 NumPy 格式。

- **data_path** （*pathlib.PosixPath*） -

    输出目录的路径。

- **batch_files** （*list*） -

    生成的文件名列表。

## 方法\{#methods}

以下是 **LocalBulkWriter** 类的方法：

## 示例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import LocalBulkWriter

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
writer.commit()
```

