---
title: "path_replace() | Python"
slug: /python/python/FieldOp-path_replace
sidebar_label: "path_replace()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "アップサート中に、親フィールドを基準とするパスで選択された値を置き換える操作を作成します。 | Python"
type: origin
token: shared-FieldOp-path_replace
displayed_sidebar: pythonSidebar

---

# path_replace()

アップサート中に、親フィールドを基準とするパスで選択された値を置き換える操作を作成します。

## リクエスト構文\{#request-syntax}

```python
FieldOp.path_replace(path: str) -> FieldPartialUpdateOp
```

**パラメーター：**

- **path**（*str*）

    **[必須]**

    置き換える値の、親フィールドを基準とするパスです。構造体の場合は、`[index]` を使用して要素全体を 1つ置き換えるか、`[index][child]` を使用して子を 1つ置き換えます。各オペランド行には 1つの構造体要素が含まれ、子パスの場合は選択された子のみが含まれます。

**戻り値の型：**

*FieldPartialUpdateOp*

**戻り値：**

PATH_REPLACE の動作を選択する操作メッセージです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    **path** が空でない文字列でない場合にスローされます。

## 例\{#example}

パスを使用して、構造体フィールドの子を 1つ置き換えます。

```python
from pymilvus import FieldOp, MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection with a STRUCT field and load it
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="meta", datatype=DataType.STRUCT, nullable=True)
client.create_collection(collection_name="book_chunks", schema=schema)
index_params = client.prepare_index_params()
index_params.add_index(field_name="vector", index_type="AUTOINDEX", metric_type="COSINE")
client.create_index(collection_name="book_chunks", index_params=index_params)
client.load_collection(collection_name="book_chunks")

client.upsert(
    collection_name="book_chunks",
    data=[
        {
            "id": 1,
            "vector": [0.1, 0.2, 0.3],
            "meta": [{"tags": ["science"]}],
        }
    ],
    field_ops={"meta": FieldOp.path_replace("[1][tags]")},
)
```
