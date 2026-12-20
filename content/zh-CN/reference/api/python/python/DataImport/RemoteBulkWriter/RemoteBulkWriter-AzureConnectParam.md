---
title: "AzureConnectParam | Python"
slug: /python/python/RemoteBulkWriter-AzureConnectParam
sidebar_label: "AzureConnectParam"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "AzureConnectParam 实例为 RemoteBulkWriter 实例设置连接参数。 | Python"
type: docx
token: C2YSddNqZoDNmNxWqqEcuzhKn4f
sidebar_position: 2
keywords: 
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - AzureConnectParam
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# AzureConnectParam

**AzureConnectParam** 实例为 **[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** 实例设置连接参数。

```python
class pymilvus.RemoteBulkWriter.AzureConnectParam
```

## 构造函数\{#constructor}

通过一组参数构造 **AzureConnectParam** 对象，例如 **container_name**、**account_url**、**credential** 等。

<Admonition type="info" icon="📘" title="Notes">

**AzureConnectParam** 对象定义了 Milvus 连接到 Azure blob 存储桶所需的参数。

在初始化 **[RemoteBulkWriter](./RemoteBulkWriter-RemoteBulkWriter)** 对象之前，您需要创建此对象。

</Admonition>

```python
from pymilvus.bulk_writer import RemoteBulkWriter

connect_param = RemoteBulkWriter.AzureConnectParam(
    container_name="string",
    conn_str="string",
    account_url="string",
    credential="string",
    upload_chunk_size=8 * 1024 * 1024,
    upload_concurrency=4,
)
```

**参数：**

- **container_name** （*str*）

    **[必需]**

    要连接的远程 Azure blob 存储容器的名称。

- **conn_str** （*str*）

    **[必需]**

    Azure Storage 账户的连接字符串，可解析为 **account_url** 和 **credential**。要生成连接字符串，请参见 [此链接](https://learn.microsoft.com/en-us/azure/storage/common/storage-configure-connection-string)。

- **account_url** （*str*）

    格式类似于 `https://<storage-account>.blob.core.windows.net` 的字符串。

    有关更多信息，请参见 [此链接](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-overview)。

    该值默认为 **None**。

- **credential** （*Optional[Union[str, Dict[str, str]]]*）

    该账户的访问密钥。有关更多信息，请参见 [此链接](https://learn.microsoft.com/en-us/azure/storage/common/storage-account-keys-manage?tabs=azure-portal#view-account-access-keys)。

    该值默认为 **None**。

- **upload_chunk_size** （*int*）

    如果 blob 大小大于此值或未知，则 blob 会通过并行连接分块上传。此参数会传递给 Azure 的 **max_single_put_size**。有关更多信息，请参见 [此链接](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blob-upload-python#specify-data-transfer-options-for-upload)。

    该值默认为 **8,388,608** 字节，即 **8** MB。

- **upload_concurrency** （*int*）

    分块上传时要使用的最大并行连接数。

    该值默认为 **4**。

    此参数会传递给 Azure 的 **max_concurrency**。有关更多信息，请参见 [此链接](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blob-upload-python#specify-data-transfer-options-for-upload)。

**返回类型：**

*AzureConnectParam*

**返回：**

一个 **AzureConnectParam** 对象。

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

# Set up Azure blob storage connection parameters
connect_param = RemoteBulkWriter.AzureConnectParam(
    container_name="my-container",
    conn_str="<your-connection-string>",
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

