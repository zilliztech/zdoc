---
title: "create_field_schema() | Python"
slug: /python/python/Collections-create_field_schema
sidebar_label: "create_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会创建字段 Schema。它封装了 FieldSchema。 | Python"
type: origin
token: shared-Collections-create_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_field_schema()

此操作会创建字段 Schema。它封装了 [FieldSchema](./FieldSchema-FieldSchema)。

## 请求语法\{#request-syntax}

```python
MilvusClient.create_field_schema(
    name: str,
    data_type: DataType,
    desc: str = "",
    **kwargs
) -> FieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

这是一个类方法。您应按如下方式调用此方法：`MilvusClient.create_field_schema()`。

</Admonition>

**参数：**

- **name** （*str*）

    **[必需]**

    字段的名称。

- **data_type** （*[DataType](./Collections-DataType)*）

    **[必需]**

    字段的数据类型。

- **desc** （*str*）

    字段的描述。

- **kwargs** （*dict*）

    传递给底层 `FieldSchema` 的其他关键字参数，例如用于主键的 **is_primary**、用于自动生成 ID 的 **auto_id**、用于向量字段的 **dim** 和用于 VARCHAR 字段的 **max_length**。

**返回类型：**

*[FieldSchema](./FieldSchema-FieldSchema)*

**返回：**

所创建的字段 Schema。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient, DataType

field = MilvusClient.create_field_schema(
    name="id",
    data_type=DataType.INT64,
    is_primary=True,
)
```
