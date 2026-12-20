---
title: "add_field() | Python"
slug: /python/python/StructFieldSchema-add_field
sidebar_label: "add_field()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会为结构体数组字段中的结构体元素 Schema 添加一个字段。 | Python"
type: docx
token: ACHhd1AsKoJaHIxqnNfcV8ljnpd
sidebar_position: 1
keywords: 
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - Zilliz
  - Zilliz Cloud
  - 云
  - add_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# add_field()

此操作会为结构体数组字段中的结构体元素 Schema 添加一个字段。

## 请求语法\{#request-syntax}

```python
add_field(
    field_name: str,
    datatype: DataType
)
```

**参数：**

- **field_name** （*string*）

    **[必需]**

    字段的名称。

- **[datatype](./Collections-DataType)** （*[DataType](./Collections-DataType)*）

    **[必需]**

    字段的数据类型。

    为不同字段选择数据类型时，您可以从以下选项中进行选择。有关详细信息，请参见 [结构体数组](https://milvus.io/docs/array-of-structs.md)。

    `DataType.ARRAY` 子字段需要标量 `element_type` 和 `max_capacity`。在 PyMilvus v3.0.3 及更高版本中可用。

- **max_length** （*int*）

    允许插入的字符串的最大字节长度。请注意，多字节字符（例如 Unicode 字符）每个可能占用一个以上字节，因此请确保插入的字符串的字节长度不超过指定限制。值范围：1 到 65,535。

    对于 **DataType.VARCHAR** 字段，此参数为必填项。

- **element_type** （*[DataType](./Collections-DataType)*）

    `DataType.ARRAY` 子字段中元素的数据类型。该值必须是标量类型。在 PyMilvus v3.0.3 及更高版本中可用。

- **element_nullable** （*bool*）

    `DataType.ARRAY` 子字段的标量叶子节点是否可以为 null。在 PyMilvus v3.0.3 及更高版本中可用。

- **max_capacity** （*int*）

    `DataType.ARRAY` 子字段中元素的最大数量。在 PyMilvus v3.0.3 及更高版本中可用。

- **dim** （*int*）

    向量嵌入的维度。该值应为大于 1 的整数。

- **mmap_enabled** （*bool*）

    Milvus 是否将字段数据映射到内存中，而不是将其完全加载。有关详细设置，请参见 MMap-enabled Data Storage。

**返回类型：**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**返回：**

一个 **[StructFieldSchema](./StructFieldSchema-StructFieldSchema)** 对象包含已添加到 Schema 中的字段。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import DataType, FieldSchema, StructFieldSchema

schema = StructFieldSchema()

# Add the vector field
schema.add_field(
    field_name="vector_02",
    datatype=DataType.FLOAT_VECTOR,
    dim=768
)

# Add a scalar field to the schema
schema.add_field(
    field_name="scalar_01",
    datatype=DataType.INT32
)
```
