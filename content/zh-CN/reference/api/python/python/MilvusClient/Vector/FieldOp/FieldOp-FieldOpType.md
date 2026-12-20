---
title: "FieldOpType | Python"
slug: /python/python/FieldOp-FieldOpType
sidebar_label: "FieldOpType"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "字段级部分更新操作类型的枚举别名。 | Python"
type: docx
token: I8zBdZOdaorBS1xAxl4cC4E5njf
sidebar_position: 4
keywords: 
  - Elastic 向量 Database
  - Pinecone 与 Milvus
  - Chroma 与 Milvus
  - Annoy 向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - FieldOpType
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldOpType

字段级部分更新操作类型的枚举别名。

```python
class FieldPartialUpdateOp.OpType:
    REPLACE = 0
    ARRAY_APPEND = 1
    ARRAY_REMOVE = 2
    PATH_REPLACE = 3
```

**常量：**

- **REPLACE**（0）

    替换当前字段值。

- **ARRAY_APPEND**（1）

    将传入的元素追加到当前数组。

- **ARRAY_REMOVE**（2）

    从当前数组中移除所有匹配的传入元素。

- **PATH_REPLACE**（3）

    替换由相对于父字段的路径选定的值。对于结构体，使用 `[index]` 替换一个完整元素，或使用 `[index][child]` 替换一个子元素。

## 示例\{#example}

将操作消息与导出的枚举值进行比较。

```python
from pymilvus import FieldOp, FieldOpType

op = FieldOp.array_append()
assert op.op == FieldOpType.ARRAY_APPEND
```
