---
title: "create_database() | Python"
slug: /python/python/Database-create_database
sidebar_label: "create_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、データベースを作成します。 | Python"
type: docx
token: S278drWUVoRZ5fx8XkfcWaZfnwh
sidebar_position: 2
keywords: 
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - zilliz
  - zilliz cloud
  - クラウド
  - create_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_database()

この操作は、データベースを作成します。

## リクエスト構文\{#request-syntax}

```python
create_database(
    db_name: str, 
    properties: Optional[dict] = None,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **db_name** (*string*)

    **[必須]**

    作成するデータベースの名前です。

- **properties** (*dict* | *None*)

    作成するデータベースのプロパティです。設定可能なデータベースプロパティは以下の通りです：

    - **データベース.replica.number** (*int*)

        データベースのレプリカ数です。

    - **データベース.resource_groups** (*[]str*)

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb** (*int*)

        データベースに割り当てるディスククォータ（**MB** 単位）です。

    - **データベース.max.コレクション** (*int*)

        データベースで許可されるコレクションの最大数です。

    - **データベース.force.deny.writing** (*bool*)

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading** (*bool*)

        データベース内のすべての読み取り操作を拒否するかどうかです。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。これを *None* に設定すると、レスポンスが到着したとき、またはエラーが発生したときにタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

client.create_database(
    db_name="my_db"
)
```

