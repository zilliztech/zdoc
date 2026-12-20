---
title: "prepare_index_params() | Python"
slug: /python/python/Management-prepare_index_params
sidebar_label: "prepare_index_params()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会准备索引参数，以便为特定 Collection 构建索引。 | Python"
type: docx
token: CAzpdAw3wo4ZqrxhjTLcEGBBn1S
sidebar_position: 11
keywords: 
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - 托管 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - prepare_index_params()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# prepare_index_params()

此操作会准备索引参数，以便为特定 Collection 构建索引。

## 请求语法\{#request-syntax}

```python
pymilvus.MilvusClient.prepare_index_params(field_name: str = "") -> IndexParams
```

**参数：**

- **field_name** （*str*）
该值默认为 `""`。
用于构建索引的字段名称。省略时，您稍后可以通过返回的 `IndexParams.add_index()` 添加字段名称。

**返回类型：**

*IndexParams*

**返回：**

**IndexParams** 包含 **IndexParam** 对象列表。

- **IndexParams**

    **IndexParam** 对象列表。

```text
    ├── IndexParams 
    │       └── add_index()
```

    它提供 **[add_index()](./Management-add_index)** 方法，用于向列表添加索引。

**异常：**

无

## 示例\{#example}

```python
from pymilvus import MilvusClient

index_params = MilvusClient.prepare_index_params()
```

- [add_index()](./Management-add_index)

- [create_index()](./Management-create_index)

- [describe_index()](./Management-describe_index)

- [drop_index()](./Management-drop_index)

- [list_indexes()](./Management-list_indexes)

