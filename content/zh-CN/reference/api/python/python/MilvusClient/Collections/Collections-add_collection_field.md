---
title: "add_collection_field() | Python"
slug: /python/python/Collections-add_collection_field
sidebar_label: "add_collection_field()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会向现有 Collection 添加一个新的标量字段，而无需重新创建该 Collection。由于内部 Schema 同步，该字段几乎会立即变为可用，延迟极小。 | Python"
type: docx
token: MJmwdWRwgoLKtExkF6bcKBPTnQh
sidebar_position: 20
keywords: 
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - add_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# add_collection_field()

此操作会向现有 Collection 添加一个新的标量字段，而无需重新创建该 Collection。由于内部 Schema 同步，该字段几乎会立即变为可用，延迟极小。

<Admonition type="info" icon="📘" title="Notes">

如果该 Collection 已启用动态字段，而您添加的静态字段与现有动态字段键同名，则该静态字段会遮盖该动态字段键。原始动态值仍可通过 `$meta['field_name']` 语法访问。

</Admonition>

<Admonition type="info" icon="📘" title="Notes">

这不适用于外部 Collection。

</Admonition>

## 请求语法\{#request-syntax}

```python
add_collection_field(
    collection_name: str,
    field_name: str,
    data_type: DataType,
    desc: str = "",
    timeout: Optional[float] = None,
    **kwargs
)
```

**参数：**

- **collection_name** （*string*） -

    **[必需]**

    目标 Collection 的名称。

- **field_name** （*string*） -

    **[必需]**

    新字段的名称。

    使用 `field_name="clips[lang]"` 向现有结构体添加子字段。该类型描述一个结构体元素，并要求设置 `nullable=True`。在 PyMilvus v3.0.3 及更高版本中可用。

- **data_type** （*[DataType](./Collections-DataType)*） -

    **[必需]**

    新字段的数据类型。有关支持的类型，请参见 [DataType](./Collections-DataType)。

- **desc** （*string, optional*） -

    字段的简要说明。

- **timeout** （*float*） -

    RPC 请求的超时时间（以秒为单位）。如果为 `None`，则该调用会无限期等待。

- **kwargs** （*dict, optional*） -

    其他参数包括：

    - **nullable** （*bool*）：

        对于动态添加的字段，必须将其设置为 `True`，以兼容没有新字段值的现有 Entity。

    - **default_value** （*DataType-specific*）：

        如果数据插入时未提供值，则字段使用此默认值。

    - **max_length** （*int*）：

        对于 `DataType.VARCHAR` 字段为必填项。设置字符串允许的最大字节长度（1 到 65,535）。

    - **element_type** （*[DataType](./Collections-DataType)*）：

        对于 `DataType.ARRAY` 字段为必填项。指定数组中元素的数据类型。

    - **max_capacity** （*int*）：

        对于 `DataType.ARRAY` 字段为必填项。定义数组中的最大元素数量。对于添加到结构体的 Array 子字段，此参数用于设置内部数组容量。

    - **element_nullable** （*bool*）：

        对于添加到结构体的 Array 子字段，控制数组的标量叶子节点是否可以为 null。在 PyMilvus v3.0.3 及更高版本中可用。

**返回类型：**

*None*

**返回：**

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#examples}

**示例 1：** 添加基本可空字段

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="product_catalog",
    dimension=4,
)

client.add_collection_field(
    collection_name="product_catalog",
    field_name="created_timestamp",
    data_type=DataType.INT64,
    nullable=True  # Required for added fields
)
```

**示例 2：** 添加带默认值的字段

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(
    collection_name="product_catalog_2",
    dimension=4,
)

client.add_collection_field(
    collection_name="product_catalog_2",
    field_name="priority_level",
    data_type=DataType.VARCHAR,
    max_length=20,
    nullable=True,          # Required for added fields
    default_value="standard"  # Default value for existing entities
)
```
