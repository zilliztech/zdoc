---
title: "FieldOp | Python"
slug: /python/python/FieldOp-FieldOp
sidebar_label: "FieldOp"
beta: PUBLIC
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"フィールドレベルの部分更新操作向けのファクトリクラス。 | Python"
type: docx
token: LKTzdLal1oEAJYxzEWJcfgkgnhb
sidebar_position: 3
keywords: 
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - FieldOp
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# FieldOp

フィールドレベルの部分更新操作向けのファクトリクラスです。

**戻り値の型：**

*FieldOp*

**戻り値：**

静的メソッドを使用してフィールドの部分更新操作メッセージを作成するファクトリクラスです。

利用可能なファクトリメソッドは以下の通りです。

- [replace()](./FieldOp-replace)：操作を省略した場合と同等の REPLACE 操作を作成します。
- [path_replace()](./FieldOp-path_replace)：親フィールドを基準とするパスで選択した値を置き換える PATH_REPLACE 操作を作成します。PyMilvus v3.0.3 以降で使用できます。
- [array_append()](./FieldOp-array_append)：現在の配列に要素を追加する ARRAY_APPEND 操作を作成します。
- [array_remove()](./FieldOp-array_remove)：現在の配列から一致する要素を削除する ARRAY_REMOVE 操作を作成します。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

既存の配列を置き換える代わりに、FieldOp.array_append() を使用して値を追加します。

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
