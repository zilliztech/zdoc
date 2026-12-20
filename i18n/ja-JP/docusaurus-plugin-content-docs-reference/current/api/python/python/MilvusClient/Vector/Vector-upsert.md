---
title: "upsert() | Python"
slug: /python/python/Vector-upsert
sidebar_label: "upsert()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作では、特定のコレクションに新しいデータを挿入するか、既存のデータを更新します。配列フィールドの部分更新もオプションで実行できます。 | Python"
type: docx
token: UjjpdBwaooRDdlxFHScc6dKwnTg
sidebar_position: 8
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - クラウド
  - upsert()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# upsert()

この操作では、既存のエンティティを更新し、新しいエンティティをコレクションに挿入します。

## リクエスト構文\{#request-syntax}

```python
upsert(
    collection_name: str,
    data: Union[Dict, List[Dict]],
    timeout: Optional[float] = None,
    partition_name: Optional[str] = "",
    **kwargs,
) -> Dict
```

**パラメーター：**

- **collection_name** (*str*)
**[必須]**
エンティティが upsert されるコレクションの名前です。

- **data** (*Union[Dict, List[Dict]]*)
**[必須]**
upsert するエンティティです。イテラブルな入力は必要に応じてリストに変換されます。

- **timeout** (*Optional[float]*)
デフォルト：`None`
RPC を待機する最大時間（秒）です。この値はクライアントのデフォルトを上書きします。

- **partition_name** (*Optional[str]*)
デフォルト：`""`
エンティティが upsert されるパーティションの名前です。

- **kwargs** (*Any*)
追加の upsert オプションです。

    - **partial_update** (*bool*)
デフォルト：`False`
指定されたフィールドのみを更新するかどうかを制御するフラグです。`True` の場合は、指定されていないフィールドは変更されません。

    - **field_ops** (*Optional[Dict[str, Any]]*)
デフォルト：`None`
部分更新中に適用されるフィールドごとのマージ操作です。各値には、`FieldOp` ファクトリの結果（`replace`、`path_replace`、`array_append`、または `array_remove`）、または `FieldPartialUpdateOp` メッセージを指定できます。`replace` 以外の操作では、部分更新が有効になります。

**戻り値の型：**

*dict*

**戻り値：**

upsert されたエンティティの数を含む辞書です。

```python
{'upsert_count': 1, 'ids': [...]}
```

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**
サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。正確な失敗の詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#example}

upsert の使用例を示します。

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
