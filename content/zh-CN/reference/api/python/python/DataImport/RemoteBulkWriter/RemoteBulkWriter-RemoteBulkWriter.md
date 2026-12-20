---
title: "RemoteBulkWriter | Python"
slug: /python/python/RemoteBulkWriter-RemoteBulkWriter
sidebar_label: "RemoteBulkWriter"
beta: false
added_since: v2.3.x
last_modified: v2.5.x
deprecate_since: false
notebook: false
description: "RemoteBulkWriter 实例会将您的原始数据以 Zilliz Cloud 可识别的格式写入兼容 AWS S3 的存储桶。 | Python"
type: docx
token: BDP4dew9to9tQoxNEMPcBR5xnZb
sidebar_position: 4
keywords: 
  - 近似最近邻搜索
  - DiskANN
  - 稀疏向量
  - 向量维度
  - Zilliz
  - Zilliz Cloud
  - 云
  - RemoteBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# RemoteBulkWriter

**RemoteBulkWriter** 实例会将您的原始数据以 Milvus 可识别的格式写入兼容 AWS S3 的存储桶。

```python
class pymilvus.RemoteBulkWriter
```

## 构造函数\{#constructor}

使用一组参数（如 **schema**、**remote_path** 和 **connect_param** 等）构造 **RemoteBulkWriter** 对象。

<Admonition type="info" icon="📘" title="Notes">

**RemoteBulkWriter** 对象旨在将您的原始数据以 Milvus 可识别的格式重写至兼容 AWS S3 的存储桶中。

</Admonition>

```python
from pymilvus import CollectionSchema
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

writer = RemoteBulkWriter(
    schema=CollectionSchema(),
    remote_path="string",
    connect_param=RemoteBulkWriter.ConnectParam(),
    chunk_size=512*1024*1024,
    file_type=BulkFileType.PARQUET
)
```

**参数：**

- **schema**（*[CollectionSchema](./CollectionSchema-CollectionSchema)*）

    **[必需]**

    重写后的数据要导入的目标 Collection 的 Schema。

- **remote_path**（*str*）

    **[必需]**

    用于存放重写后数据的目录路径。

- **connect_param**（*[ConnectParam](./RemoteBulkWriter-S3ConnectParam)*）

    **[必需]**

    用于连接远程存储桶的参数。该参数可以是 **S3ConnectParam** 或 **AzureConnectParam** 对象。

- **chunk_size**（*int*）

    文件 Segment 的最大大小。

    在重写您的原始数据时，Milvus 会将原始数据拆分为多个 Segment。

    该值默认为 1,073,741,824 字节，即 1,024 MB。

    <Admonition type="info" icon="📘" title="Notes">
    
    **BulkWriter** 对您的数据进行 Segment 划分的方式因目标文件类型而异。
    
    如果生成的文件超过指定的 Segment 大小，**BulkWriter** 会创建多个文件并按序号命名，每个文件都不大于该 Segment 大小。

    </Admonition>

- **file_type**（*[BulkFileType](./DataImport-BulkFileType)*）

    输出文件的类型。

    该值默认为 **BulkFileType.PARQUET**。

    可选值包括 **BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV** 和 **BulkFileType.JSONL**。

- **config**（*dict*）

    用于指定处理 CSV 文件时可选配置的字典。仅当 **file_type** 设置为 **BulkFileType.CSV** 时，此参数才可用。示例配置如下：

    ```python
    config={
        "sep": "\t",
        "nullkey": "NULL"
    }
    ```

    - **sep**（*string*）

        CSV 文件的分隔符。该值必须是长度为 1 的字符串，默认为 `","`。不允许使用以下字符串：`"\0"`、`"\n"`、`"\r"`、`"""`。

    - **nullkey**（*string*）

        表示空值的特殊字符串。该值默认为空字符串：`""`。

**返回类型：**

*RemoteBulkWriter*

**返回：**

一个 **RemoteBulkWriter** 对象。

**异常：**

- **SchemaNotReadyException**

    当提供的 Schema 无效时，将引发此异常。

## 属性\{#properties}

- **data_path**（*pathlib.PosixPath*）

    输出目录的路径。

- **batch_files**（*list*）

    生成的文件名列表。

## 类\{#classes}

`RemoteBulkWriter` 类包含以下类：

- ConnectParam

## 方法\{#methods}

`RemoteBulkWriter` 类包含以下方法：

## 示例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up bucket connection parameters
connect_param = RemoteBulkWriter.ConnectParam(
    endpoint="storage.googleapis.com", # use 's3.amazonaws.com' for AWS
    access_key="ACCESS_KEY",
    secret_key="SECRET_KEY",
    bucket_name="BUCKET_NAME",
    secure=True,
)

# Set up a remote bulk writer
writer = RemoteBulkWriter(
    schema=schema,
    remote_path="/path/to/bucket/prefix",
    connect_param=connect_param,
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)

# Commit the appended data
writer.commit()
```
