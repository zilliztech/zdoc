---
title: "describe_database() | Python"
slug: /python/python/Database-describe_database
sidebar_label: "describe_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作では、指定したデータベースに関する詳細情報を一覧表示します。 | Python"
type: docx
token: LEaYdk179oZn0vxqa0lcn4mnnrg
sidebar_position: 3
keywords: 
  - セマンティック検索とは
  - 埋め込みモデル
  - 画像類似検索
  - コンテキストウィンドウ
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_database()

この操作では、指定したデータベースに関する詳細情報を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
describe_database(
    db_name: str, 
    timeout: Optional[float] = None,
    **kwargs,
) -> Dict
```

**パラメーター：**

- **db_name** (*string*)

    **[必須]**

    詳細を取得するデータベースの名前です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。*None* に設定すると、応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*Dict*

**戻り値：**

指定したデータベースの詳細情報を含む辞書です。

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.describe_database(
    db_name="my_db"
)

# {
#   "name": "my_db",
#   "a": "b",
#.  "c": "d",
# }
```
