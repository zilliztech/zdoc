---
title: "upsert() | Python"
slug: /python/python/Vector-upsert
sidebar_label: "upsert()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作会插入新数据或更新特定 Collection 中的现有数据，并可选择对数组字段执行部分更新。 | Python"
type: docx
token: UjjpdBwaooRDdlxFHScc6dKwnTg
sidebar_position: 8
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量 Database
  - 向量索引
  - zilliz
  - zilliz cloud
  - 云
  - upsert()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# upsert()

此操作会更新现有 Entity，并将新 Entity 插入到 Collection 中。

## 请求语法\{#request-syntax}

```python
upsert(
    collection_name: str,
    data: Union[Dict, List[Dict]],
    timeout: Optional[float] = None,
    partition_name: Optional[str] = "",
    **kwargs,
) -> Dict
```

**参数：**

- **collection_name** (*str*)
**[必需]**
用于 upsert Entity 的 Collection 名称。

- **data** (*Union[Dict, List[Dict]]*)
**[必需]**
要 upsert 的 Entity。必要时，可迭代输入会转换为列表。

- **timeout** (*Optional[float]*)
该值默认为 `None`。
等待 RPC 的最长时间（以秒为单位）。此值会覆盖客户端的默认值。

- **partition_name** (*Optional[str]*)
该值默认为 `""`。
用于 upsert Entity 的 Partition 名称。

- **kwargs** (*Any*)
额外的 upsert 选项。

    - **partial_update** (*bool*)
该值默认为 `False`。
控制是否仅更新指定字段的标志。当为 `True` 时，未指定的字段保持不变。

    - **field_ops** (*Optional[Dict[str, Any]]*)
该值默认为 `None`。
在部分更新期间应用的逐字段合并操作。每个值可以是 `FieldOp` 工厂结果（`replace`、`path_replace`、`array_append` 或 `array_remove`），也可以是 `FieldPartialUpdateOp` 消息。除 `replace` 以外的任何操作都会启用部分更新。

**返回类型：**

*dict*

**返回：**

包含已 upsert Entity 数量的字典。

```python
{'upsert_count': 1, 'ids': [...]}
```

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息，以获取确切的失败详情。

## 示例\{#example}

演示 upsert 的用法。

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
