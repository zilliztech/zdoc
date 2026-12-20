---
title: "VolumeBulkWriter | Python"
slug: /python/python/VolumeBulkWriter-VolumeBulkWriter
sidebar_label: "VolumeBulkWriter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "VolumeBulkWriter 实例会将本地数据以文件形式写入 Zilliz Cloud 存储卷，以便批量导入。 | Python"
type: docx
token: KOiCdsfhvoyfgdxbzbFcZOHmnXf
sidebar_position: 3
keywords: 
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - VolumeBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeBulkWriter

添加连接行为和本地输出路径行为。

## 请求语法\{#request-syntax}

```python
# include-start zilliz
VolumeBulkWriter(
    schema: CollectionSchema,
    remote_path: str,
    cloud_endpoint: str,
    api_key: str,
    volume_name: str,
    chunk_size: int = 1024 * MB,
    file_type: BulkFileType = BulkFileType.PARQUET,
    config: Optional[dict] = None,
    connect_type: ConnectType = ConnectType.AUTO,
    **kwargs,
)
# include-end
```

**参数：**

- **schema** （*[CollectionSchema](./CollectionSchema-CollectionSchema)*）

    **[必需]**

    目标 Collection 的 Schema，重写后的数据将导入到该 Collection 中。

- **remote_path** （*str*）

    **[必需]**

    用于存放重写后数据的存储卷中的远程路径。

- **cloud_endpoint** （*str*）

    **[必需]**

    承载目标存储卷的 Zilliz Cloud 集群的 Endpoint。

- **api_key** （*str*）

    **[必需]**

    用于向 Zilliz Cloud 集群进行身份验证的 API key。

- **volume_name** （*str*）

    **[必需]**

    目标存储卷的名称。

- **chunk_size** （*int*）

    文件 Segment 的最大大小。

    在重写您的原始数据时，Milvus 会将您的原始数据拆分为多个 Segment。

    该值默认为 **1,073,741,824** 字节，即 **1,024** MB。

- **file_type** （*[BulkFileType](./DataImport-BulkFileType)*）

    输出文件的类型。

    该值默认为 **BulkFileType.PARQUET**。

    可选值包括 **BulkFileType.NUMPY**、**BulkFileType.JSON**、**BulkFileType.PARQUET**、**BulkFileType.CSV** 和 **BulkFileType.JSONL**。

- **config** （*dict*）

    写入器的附加配置。

- **connect_type** （*ConnectType*）

    用于访问目标存储卷的连接类型。

    该值默认为 **ConnectType.AUTO**。

    `ConnectType` 枚举支持以下值：

    - **ConnectType.AUTO**

        根据云和区域自动解析 Endpoint。

    - **ConnectType.INTERNAL**

        通过集群的内部 Endpoint 连接。

    - **ConnectType.PUBLIC**

        通过集群的公共 Endpoint 连接。

**返回类型：**

*VolumeBulkWriter*

**返回：**

一种在本地暂存批量文件并将已提交文件上传到所配置的 Zilliz Cloud 存储卷的写入器。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息以了解确切的失败详情。

## 属性\{#properties}

- **data_path** （*str*）

    存储卷中存放已上传数据的远程路径。

- **batch_files** （*list*）

    已上传到存储卷的远程文件列表。

## 方法\{#methods}

- **get_volume_upload_result()**

    返回目标存储卷中已上传数据的元数据。

    **返回类型：**

    *dict*

    **返回：**

    包含以下键的字典：

    - **volume_name** （*str*）

        目标存储卷的名称。

    - **volumeName** （*str*）

        目标存储卷的名称。

    - **path** （*str*）

        存储卷中存放已上传数据的远程路径。

## 示例\{#example}

```python
# include-start zilliz
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import VolumeBulkWriter

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up a volume bulk writer
writer = VolumeBulkWriter(
    schema=schema,
    remote_path="/remote/output",
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    volume_name="book-volume",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)

# Commit the appended data and upload it to the volume
def callback():
    print("Commit completes")

writer.commit(call_back=callback)
# include-end
```
