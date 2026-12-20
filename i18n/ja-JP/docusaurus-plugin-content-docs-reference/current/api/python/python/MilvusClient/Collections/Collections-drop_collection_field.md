---
title: "drop_collection_field() | Python"
slug: /python/python/Collections-drop_collection_field
sidebar_label: "drop_collection_field()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、フィールド名またはフィールド ID を指定して、既存のコレクションスキーマからフィールドを削除します。 | Python"
type: docx
token: SpmqdHRBjoRKQuxTibQcx0zMnnb
sidebar_position: 27
keywords: 
  - 大規模言語モデル
  - ベクトル化
  - k 最近傍アルゴリズム
  - ANNS
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_collection_field()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_collection_field()

この操作は、フィールド名またはフィールド ID を指定して、既存のコレクションスキーマからフィールドを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_collection_field(
    self,
    collection_name: str,
    field_name: str = "",
    field_id: int = 0,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name** (*str*)

    対象コレクションの名前です。

- **field_name** (*str*)

    削除するフィールドの名前です。フィールドを名前で識別する場合に指定します。

- **field_id** (*int*)

    削除するフィールド ID です。ワークフローでフィールド ID によってスキーマを追跡する場合に使用します。

- **timeout** (*Optional[float]*)

    この操作のタイムアウトを秒単位で指定します。

- **kwargs** (*dict*)

    基盤となる RPC に渡される追加のリクエストオプションです。

**戻り値の型：**

*NoneType*

**戻り値：**

この操作はデータを返しません。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    コレクションが存在しない場合、フィールドを解決できない場合、またはリクエストが失敗した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection that contains the field to drop
schema = client.create_schema(auto_id=False)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="vector", datatype=DataType.FLOAT_VECTOR, dim=3)
schema.add_field(field_name="legacy_score", datatype=DataType.FLOAT)
client.create_collection(collection_name="products", schema=schema)

client.drop_collection_field(
    collection_name="products",
    field_name="legacy_score",
)
```
