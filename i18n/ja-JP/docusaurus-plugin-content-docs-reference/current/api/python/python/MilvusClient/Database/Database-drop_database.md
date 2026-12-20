---
title: "drop_database() | Python"
slug: /python/python/Database-drop_database
sidebar_label: "drop_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したデータベースを削除します。 | Python"
type: docx
token: Vjd7dE5OyoGvYaxd7OCcubBWnLd
sidebar_position: 4
keywords: 
  - ベクトル検索
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_database()

この操作は、指定したデータベースを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_database(
    db_name: str, 
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **db_name**（*string*）

    **[必須]**

    削除するデータベースの名前です。

- **timeout**（*float* | *None*）

    この操作のタイムアウト期間です。*None* に設定すると、応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.drop_database("my_db")
```
