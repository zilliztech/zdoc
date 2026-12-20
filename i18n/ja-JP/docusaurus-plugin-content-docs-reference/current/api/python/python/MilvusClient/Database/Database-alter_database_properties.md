---
title: "alter_database_properties() | Python"
slug: /python/python/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: false
added_since: v2.5.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"この操作は、指定されたデータベースのプロパティを変更します。 | Python"
type: docx
token: HCWBdorQdoONw2xaawacJWQkn1e
sidebar_position: 1
keywords: 
  - 最近傍検索
  - エージェント型 RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_database_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_database_properties()

この操作は、指定されたデータベースのプロパティを変更します。

## リクエスト構文\{#request-syntax}

```python
alter_database_properties(
    db_name: str, 
    properties: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **db_name** (*string*)

    **[必須]**

    プロパティを変更するデータベースの名前です。

- **properties** (*dict* | *None*)

    変更するプロパティと変更後の値を指定します。指定できるデータベースのプロパティは以下の通りです。

    - **データベース.replica.number** (*int*)

        データベースのレプリカ数です。

    - **データベース.resource_groups** (*[]str*)

        データベース専用のリソースグループです。

    - **データベース.diskQuota.mb** (*int*)

        データベースに割り当てるディスククォータです。単位はメガバイト（**MB**）です。

    - **データベース.max.コレクション** (*int*)

        データベース内で許可されるコレクションの最大数です。

    - **データベース.force.deny.writing** (*bool*)

        データベース内のすべての書き込み操作を拒否するかどうかです。

    - **データベース.force.deny.reading** (*bool*)

        データベース内のすべての読み取り操作を拒否するかどうかです。

    - **timezone** (*str*)

        データベースのデフォルトのタイムゾーンを設定します。値には、有効な [IANA time zone identifier](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) を指定する必要があります（たとえば、**Asia/Shanghai**, **America/Chicago**, または **UTC**）。詳細については、TIMESTAMPZ フィールドを参照してください。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。これを *None* に設定すると、何らかの応答またはエラーが発生したときにこの操作がタイムアウトすることを示します。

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

client.alter_database_properties(
    db_name="my_db",
    properties={"a": "f", "b": "g"}
)
```
