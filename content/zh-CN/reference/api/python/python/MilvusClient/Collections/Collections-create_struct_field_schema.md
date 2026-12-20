---
title: "create_struct_field_schema() | Python"
slug: /python/python/Collections-create_struct_field_schema
sidebar_label: "create_struct_field_schema()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作会创建结构体字段 Schema。 | Python"
type: origin
token: shared-Collections-create_struct_field_schema
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# create_struct_field_schema()

此操作会创建结构体字段 Schema。

## 请求语法\{#request-syntax}

```python
MilvusClient.create_struct_field_schema(**kwargs) -> StructFieldSchema
```

<Admonition type="info" icon="📘" title="Notes">

这是一个类方法。您应按如下方式调用此方法：`MilvusClient.create_struct_field_schema()`。

</Admonition>

**参数：**

- **nullable** （*bool*）

    结构体字段是否允许 null 值。该值默认为 **False**。

- **description** （*str*）

    结构体字段的描述。该值默认为空字符串。

**返回类型：**

*[StructFieldSchema](./StructFieldSchema-StructFieldSchema)*

**返回：**

所创建的结构体字段 Schema。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

struct_schema = MilvusClient.create_struct_field_schema()
```
