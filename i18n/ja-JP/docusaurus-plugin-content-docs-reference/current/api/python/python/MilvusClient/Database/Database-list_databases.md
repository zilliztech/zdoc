---
title: "list_databases() | Python"
slug: /python/python/Database-list_databases
sidebar_label: "list_databases()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、既存のすべてのデータベースを一覧表示します。 | Python"
type: docx
token: FZuddXocNopEufxRFGdcbvkRnnb
sidebar_position: 6
keywords: 
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - list_databases()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_databases()

この操作は、既存のすべてのデータベースを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_databases(
    timeout: Optional[float] = None,
    **kwargs,
) -> List[str]
```

**パラメーター：**

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。*None* に設定すると、応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*list*

**戻り値：**

データベース名のリストです。

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

db_list = client.list_databases()
print(db_list)
# ["my_database", "default"]
```
