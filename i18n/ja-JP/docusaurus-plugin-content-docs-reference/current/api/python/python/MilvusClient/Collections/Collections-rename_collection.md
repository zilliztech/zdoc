---
title: "rename_collection() | Python"
slug: /python/python/Collections-rename_collection
sidebar_label: "rename_collection()"
beta: false
added_since: v2.3.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は既存のコレクションの名前を変更します。 | Python"
type: docx
token: WR4qdjFUXog2JHxuJpMcWcVlnEf
sidebar_position: 18
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - zilliz
  - zilliz cloud
  - クラウド
  - rename_collection()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# rename_collection()

この操作は既存のコレクションの名前を変更します。

## リクエスト構文\{#request-syntax}

```python
rename_collection(
    old_name: str,
    new_name: str,
    target_db: Optional[str] = "",
    timeout: Optional[float] = None,
    **kwargs,
) -> None
```

**パラメーター：**

- **old_name** (*str*)

    **[必須]**

    既存のコレクションの名前です。

    存在しないコレクションを指定すると、**[MilvusException](./Exceptions-MilvusException)** が発生します。

- **new_name** (*str*)

    **[必須]**

    この操作後の対象コレクションの名前です。

    この値を **old_name** の値に設定すると、**[MilvusException](./Exceptions-MilvusException)** が発生します。

- **target_db** (*Optional[str]*)

    コレクションの移動先となるデータベースの名前です。デフォルトは空文字列です。これは、コレクションが現在のデータベースに留まることを意味します。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。この値を **None** に設定すると、何らかのレスポンスが到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a collection
client.create_collection(
    collection_name="test_collection",
    dimension=5
)

# Create the target database if it does not exist
if "my_database" not in client.list_databases():
    client.create_database(db_name="my_database")

# Rename the collection
client.rename_collection(
    old_name="test_collection",
    new_name="test_collection_renamed"
)

# Move collection to another database
client.rename_collection(
    old_name="test_collection_renamed",
    new_name="test_collection",
    target_db="my_database"
)
```
