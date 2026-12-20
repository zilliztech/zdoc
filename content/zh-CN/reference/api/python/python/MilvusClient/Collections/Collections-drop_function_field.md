---
title: "drop_function_field() | Python"
slug: /python/python/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会从现有 Collection 中移除一个函数字段，同时移除绑定的函数、该字段及其底层索引。 | Python"
type: docx
token: UxyedGPErolaikxcssgc2IF1nAh
sidebar_position: 7
keywords: 
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - drop_function_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# drop_function_field()

此操作会从 Collection 中移除一个函数及其输出字段。输出字段及其索引会随该函数一并移除。

<Admonition type="info" icon="📘" title="Notes">

此操作不适用于外部 Collection。

</Admonition>

## 请求语法\{#request-syntax}

```python
client.drop_function_field(
    collection_name: str,
    function_name: str,
    timeout: Optional[float] = None
)
```

**参数：**

- **collection_name**（*str*）

    **[必需]**

    Collection 的名称。

- **function_name**（*str*）

    **[必需]**

    要移除的函数名称。

- **timeout**（*float* | *None*）

    此操作的超时持续时间。将其设置为 **None** 表示当收到任意响应或发生任何错误时，此操作即超时。

**返回类型：**

*NoneType*

**返回：**

None

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.drop_function_field(
    collection_name="my_collection",
    function_name="bm25",
)
```

## 相关方法\{#related-methods}

- [add_function_field()](./Collections-add_function_field)

- [alter_collection_function()](./Collections-alter_collection_function)
