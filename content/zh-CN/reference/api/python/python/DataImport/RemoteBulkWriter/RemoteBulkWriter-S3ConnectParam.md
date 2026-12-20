---
title: "S3ConnectParam | Python"
slug: /python/python/RemoteBulkWriter-S3ConnectParam
sidebar_label: "S3ConnectParam"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "S3ConnectParam 实例为 RemoteBulkWriter 实例设置连接参数。 | Python"
type: docx
token: CSpOd0XgWoVAhzx5xbVcpCVfnPg
sidebar_position: 5
keywords: 
  - 信息检索
  - 降维
  - HNSW 算法
  - 向量相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - S3ConnectParam
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# S3ConnectParam

**S3ConnectParam** 实例用于为 **[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** 实例设置连接参数。

```python
class pymilvus.RemoteBulkWriter.S3ConnectParam
```

## 构造函数\{#constructor}

使用一组参数构造 **S3ConnectParam** 对象，例如 **bucket_name**、**access_key**、**secret_key** 等。

<Admonition type="info" icon="📘" title="Notes">

**S3ConnectParam** 对象定义了 Milvus 连接兼容 AWS S3 的存储桶所需的参数。

在初始化 **[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** 对象之前，您需要创建此对象。

</Admonition>

```python
from urllib3.poolmanager import PoolManager
from minio.credentials import Provider
from pymilvus.bulk_writer import RemoteBulkWriter

connect_param = RemoteBulkWriter.S3ConnectParam(
    bucket_name="string",
    endpoint="string",
    access_key="string",
    secret_key="string",
    secure=False,
    enable_virtual_style_endpoint=False,
    session_token="string",
    region="string",
    http_client=PoolManager(),
    credentials=Provider()
)
```

**参数：**

- **bucket_name**（*str*）

    要连接的远程存储桶的名称。

- **endpoint**（*str*）

    兼容 AWS S3 的服务的 Endpoint URL。

    该值可以是 MinIO 服务的 URL，也可以是任何兼容 AWS S3 的公共服务 URL。

    <table>
       <tr>
         <th><p><strong>服务名称</strong></p></th>
         <th><p><strong>Endpoint</strong></p></th>
       </tr>
       <tr>
         <td><p><strong>AWS S3</strong></p></td>
         <td><p>s3.amazonaws.com</p></td>
       </tr>
       <tr>
         <td><p><strong>GCS</strong></p></td>
         <td><p>storage.googleapis.com</p></td>
       </tr>
    </table>

- **access_key**（*str*）

    用于对指定存储桶的访问进行身份验证的访问密钥（用户 ID）。

- **secret_key**（*str*）

    用于对指定存储桶的访问进行身份验证的 secret_key（密码）。

- **secure**（*bool*）

    是否使用安全（TLS）连接访问兼容 AWS S3 的服务。

- **enable_virtual_style_endpoint**（*bool*）

    是否启用兼容 AWS S3 服务的虚拟样式 Endpoint。

- **session_token**（*str*）

    您在兼容 AWS S3 的服务中的账户会话令牌。

- **region**（*str*）

    存储桶所在区域的名称或 ID。

- **http_client**（*urllib3.poolmanager.PoolManager*）

    自定义的 HTTP 客户端。

- **credentials**（*minio.credentials.Provider*）

    您在兼容 AWS S3 的服务中的账户凭据提供程序。

**返回类型：**

*S3ConnectParam*

**返回：**

一个 **S3ConnectParam** 对象。

**异常：**

- **Exception**

    如果连接失败，则会引发此异常。

## 示例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import RemoteBulkWriter

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up AWS-S3-compatible connection parameters
connect_param = RemoteBulkWriter.S3ConnectParam(
    bucket_name="my-bucket",
    endpoint="s3.amazonaws.com",
    access_key="ACCESS_KEY",
    secret_key="SECRET_KEY",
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

