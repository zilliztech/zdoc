---
title: "FieldOp | Python"
slug: /python/python/FieldOp-FieldOp
sidebar_label: "FieldOp"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "用于字段级部分更新操作的工厂类。 | Python"
type: docx
token: LKTzdLal1oEAJYxzEWJcfgkgnhb
sidebar_position: 3
keywords: 
  - 检索增强生成
  - 大语言模型
  - 向量化
  - k 最近邻算法
  - Zilliz
  - Zilliz Cloud
  - 云
  - FieldOp
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldOp

用于字段级部分更新操作的工厂类。

**返回类型：**

*FieldOp*

**返回：**

工厂类，其静态方法用于创建字段部分更新操作消息。

可用的工厂方法如下：

- [replace()](./FieldOp-replace)：创建 REPLACE 操作，等效于省略该操作。
- [path_replace()](./FieldOp-path_replace)：创建 PATH_REPLACE 操作，用于替换由相对于父字段的路径所选定的值。在 PyMilvus v3.0.3 或更高版本中可用。
- [array_append()](./FieldOp-array_append)：创建 ARRAY_APPEND 操作，用于将元素追加到当前数组。
- [array_remove()](./FieldOp-array_remove)：创建 ARRAY_REMOVE 操作，用于从当前数组中移除匹配的元素。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息以获取确切的失败详情。

## 示例\{#example}

使用 FieldOp.array_append() 追加值，而不是替换现有数组。

```python
from pymilvus import FieldOp, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with an ARRAY field and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="tags", datatype=DataType.ARRAY, element_type=DataType.VARCHAR, max_capacity=10, max_length=64)
client.create_collection(collection_name="book_chunks", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="AUTOINDEX", metric_type="COSINE")
client.create_index(collection_name="book_chunks", index_params=index_params)
client.load_collection(collection_name="book_chunks")

client.upsert(
    collection_name="book_chunks",
    data=[{"id": 1, "vector": [0.1, 0.2, 0.3], "tags": ["science"]}],
    field_ops={"tags": FieldOp.array_append()},
)
```
