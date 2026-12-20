---
title: "CollectionSchema | Python"
slug: /python/python/CollectionSchema-CollectionSchema
sidebar_label: "CollectionSchema"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "CollectionSchema 实例表示 Collection 的 Schema。Schema 概述 Collection 的结构。 | Python"
type: docx
token: SSiodq10FoH26hx2HlccfcAgnje
sidebar_position: 2
keywords: 
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - zilliz
  - zilliz cloud
  - 云
  - CollectionSchema
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# CollectionSchema

**CollectionSchema** 实例表示 Collection 的 Schema。Schema 概述 Collection 的结构。

```python
class pymilvus.CollectionSchema
```

## 构造函数\{#constructor}

通过定义字段、数据类型和其他参数来构造 Collection 的 Schema。

```python
CollectionSchema(
    fields: list,
    description: str,
    struct_fields: Optional[List[StructFieldSchema]] = None,
    functions: Optional[List[Function]] = None,
)
```

**参数：**

- **fields** (*list*)

    **[必需]**

    一个 **[FieldSchema](./FieldSchema-FieldSchema)** 对象列表，用于定义 Collection Schema 中的字段。

    <Admonition type="info" icon="📘" title="Notes">
    
    字段 Schema 表示并包含单个字段的元数据，而 **CollectionSchema** 则将一组 [FieldSchema](./FieldSchema-FieldSchema) 对象关联起来，以定义完整的 Schema。

    </Admonition>

- **description** (*string*)

    Schema 的描述。

    如果未提供描述，则将其设置为空字符串。

- **struct_fields** (*list[[StructFieldSchema](./StructFieldSchema-StructFieldSchema)]* | *None*)

    一个 **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** 对象列表，用于定义 Collection Schema 的 struct 字段。

- **functions** (*list[[Function](./Function-Function)]* | *None*)

    一个 **[Function](./Function-Function)** 对象列表，用于定义 Collection Schema 的函数。

- **external_source** (*str*)

    外部源 URI，类似于 AWS S3 对象路径。

- **external_spec** (*str*)

    外部源规范，是一组辅助参数：

    - **format** (*str*)

        目标源数据文件的格式。

        可选值为 `parquet`、`vortex`、`lance-table`、`iceberg-table` 和 `milvus-table`。对于 `milvus-table`，将 `external_source` 设置为 Milvus 快照元数据 JSON 路径，例如 `s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`。

    - **snapshot_id** (*str*)

        Iceberg 表的 ID。仅当 `format` 为 `iceberg-table` 时适用。

    - **extfs** (*string*)

        外部文件系统设置，采用字符串化的 JSON 结构。

        可选选项如下：

        - **access_key_id** (*string*)

            您的对象存储服务的访问密钥 ID。

        - **access_key_val** (*string*)

            您的对象存储服务的访问密钥值。

        - **cloud_provider** (*string*)

            您的对象存储服务的云提供商。

        - **region** (*string*)

            您的对象存储服务的区域。

        - **use_iam** (*string*)

            是否使用 AWS IAM 进行存储桶访问身份验证。

            可选值为 `"true"` 或 `"false"`。

        - **iam_endpoint** (*string*)

            AWS IAM STS Endpoint。

        - **use_ssl** (*string*)

            是否使用 SSL 访问您的对象存储桶。

            可选值为 `"true"` 或 `"false"`。

        - **use_virtual_host** (*string*)

            是否使用虚拟主机托管进行存储桶访问。

            有关详细信息，请参见 [本文](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html)。

        - **storage_type** (*string*)

            存储类型。可选值为 `remote`。

        - **role_arn** (*string*)

            从存储桶所有者处获取的 AWS IAM Role ARN。

        - **external_id** (*string*)

            从存储桶所有者处获取的外部 ID。

        - **load_frequency** (*string*)

            Milvus 检索临时身份验证凭据的时间间隔，以秒为单位。

- **kwargs**

    - **auto_id** (*bool*)

        是否允许主字段自动递增。

        将其设置为 **True** 会使主字段自动递增。在这种情况下，不应将主字段包含在要插入的数据中，以避免出错。

        此参数不适用于外部 Collection。

    - **enable_dynamic_field** (*bool*)

        如果插入目标 Collection 的数据包含未在 Collection Schema 中定义的字段，是否允许 Milvus 将未定义字段的值保存在动态字段中。

        将其设置为 **True** 时，Milvus 和 将创建一个名为 **&#36;meta** 的字段，用于存储插入数据中的任何未定义字段及其值。

        此参数不适用于外部 Collection。

        <Admonition type="info" icon="📘" title="Notes">
        
        如果插入目标 Collection 的数据包含未在 Collection Schema 中定义的字段，这些字段将以键值对的形式保存在动态字段中。

        </Admonition>

    - **primary_field** (*str*)

        主字段的名称。

        该值应为 **fields** 中列出的字段名称。

        或者，您可以在创建 **[FieldSchema](./FieldSchema-FieldSchema)** 对象时设置 **is_primary**。

        此参数不适用于外部 Collection。

    - **partition_key_field** (*str*)

        用作 Partition Key 的字段名称。

        该值应为 **fields** 中列出的字段名称。

        设置此项后，Milvus 将管理当前 Collection 中的所有 Partition。

        或者，您可以在创建 **[FieldSchema](./FieldSchema-FieldSchema)** 对象时设置 **is_partition_key**。

        此参数不适用于外部 Collection。

        <Admonition type="info" icon="📘" title="Notes">
        
        将字段指定为 Partition Key 后，Milvus 会自动为该字段中的每个唯一值创建一个 Partition，并相应地将 Entity 保存在这些 Partition 中。
        
        当基于特定键实施数据分离（例如面向 Partition 的多租户）时，此功能特别有用。
        
        或者，您可以在创建 **CollectionSchema** 对象时设置 **partition_key_field**。

        </Admonition>

    - **partition_key_isolation** (*bool*)

        是否启用 Partition Key 隔离，以进一步提高对 Partition Key 进行标量过滤时的搜索性能。有关详细信息，请参见 [使用 Partition Key 隔离](https://milvus.io/docs/use-partition-key.md#Use-Partition-Key-Isolation)。

        此参数不适用于外部 Collection。

**返回类型：**

*CollectionSchema*

**返回：**

一个 **CollectionSchema** 对象。

**异常：**

- **FieldsTypeException**：

    当 **fields** 参数不是列表时，将引发此异常。

- **FieldTypeException**：

    当 **fields** 列表中的某个字段不是 **[FieldSchema](./FieldSchema-FieldSchema)** 对象时，将引发此异常。

- **PrimaryKeyException**：

    如果出现以下情况，将引发此异常：

    - 已设置 **primary_field** 参数，但该值不是字符串。

    - 已设置 **primary_field** 参数，但该值不是任何已列出字段的名称。

- **PartitionKeyException**：

    如果出现以下情况，将引发此异常：

    - 已设置 **partition_key_field** 参数，但该值不是字符串。

    - 已设置 **partition_key_field** 参数，但该值不是任何已列出字段的名称。

- **AutoIDException**：

    - 如果已设置 **auto_id** 参数，但该值不是布尔值，则将引发此异常。

## 示例\{#example}

```python
from pymilvus import CollectionSchema, FieldSchema, DataType

# Define fields in a schema
primary_key = FieldSchema(
    name="id",
    dtype=DataType.INT64,
    is_primary=True,
)

vector = FieldSchema(
    name="vector",
    dtype=DataType.FLOAT_VECTOR,
    dim=768
)

# Construct a schema with the predefined fields
schema = CollectionSchema(
    fields=[primary_key, vector],
    description="example_schema"
)
```

## 方法\{#methods}

以下为 `CollectionSchema` 类的方法：
