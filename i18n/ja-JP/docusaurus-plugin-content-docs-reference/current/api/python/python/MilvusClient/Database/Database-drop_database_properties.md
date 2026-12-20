---
title: "drop_database_properties() | Python"
slug: /python/python/Database-drop_database_properties
sidebar_label: "drop_database_properties()"
beta: false
added_since: v2.5.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、指定したプロパティの設定を削除します。 | Python"
type: docx
token: AdSXdtNDsoTMnJx1QoGcSsnZnWd
sidebar_position: 5
keywords: 
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - llm-as-a-judge
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_database_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_database_properties()

この操作は、指定したプロパティの設定を削除します。

## リクエスト構文\{#request-syntax}

```python
drop_database_properties(
    db_name: str,
    property_keys: List[str],
    **kwargs,
)
```

**パラメーター：**

- **db_name**（*str*）

    **[必須]**

    プロパティを削除するデータベースの名前です。

- **property_keys**（*list[str]*）

    **[必須]**

    削除するプロパティの名前です。指定できるデータベースプロパティは以下の通りです。

    - **データベース.replica.number**（*int*）

        データベースのレプリカ数です。

    - **データベース.resource_groups**（*list[str]*）

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb**（*int*）

        データベースに割り当てられた、メガバイト（**MB**）単位のディスククォータです。

    - **データベース.max.コレクション**（*int*）

        データベース内で許可されるコレクションの最大数です。

    - **データベース.force.deny.writing**（*bool*）

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading**（*bool*）

        データベース内のすべての読み取り操作を拒否するかどうかです。

    - **データベース.replica.number**（*int*）

        データベースのレプリカ数です。

    - **データベース.resource_groups**（*list[str]*）

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb**（*int*）

        データベースに割り当てられた、メガバイト（**MB**）単位のディスククォータです。

    - **データベース.max.コレクション**（*int*）

        データベース内で許可されるコレクションの最大数です。

    - **データベース.force.deny.writing**（*bool*）

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading**（*bool*）

        データベース内のすべての読み取り操作を拒否するかどうかです。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create the database
client.create_database("my_db")

client.drop_database_properties(
    db_name="my_db",
    property_keys=["database.replica.number", "database.diskQuota.mb"]
)
```
