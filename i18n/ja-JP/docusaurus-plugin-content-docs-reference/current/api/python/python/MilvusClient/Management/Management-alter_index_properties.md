---
title: "alter_index_properties() | Python"
slug: /python/python/Management-alter_index_properties
sidebar_label: "alter_index_properties()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、指定されたインデックスのプロパティを変更します。 | Python"
type: docx
token: GzNUdJIhVoWjgLxEimrctGvUnJg
sidebar_position: 14
keywords: 
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - zilliz
  - zilliz cloud
  - クラウド
  - alter_index_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_index_properties()

この操作は、指定されたインデックスのプロパティを変更します。

## リクエスト構文\{#request-syntax}

```python
alter_index_properties(
    self,
    collection_name: str,
    index_name: str,
    properties: dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **collection_name**（*str*）

    対象コレクションの名前です。

- **index_name**（*str*）

    変更するインデックスファイルの名前です。

- **properties**（*dict*）

    この操作後のプロパティとその値です。変更できるプロパティは以下の通りです。

    - **mmap.enabled**（*bool*）

        指定したインデックスに対して mmap を有効にするかどうかです。これを `true` に設定すると、指定したインデックスがディスクにオフロードされます。詳細は、[Mmap-enabled Data Storage](https://milvus.io/docs/mmap.md) を参照してください。

- **timeout**（*Optional[float]*）

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着するか、何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="https://inxx-xxxxxxxxxxxx.api.gcp-us-west1.zillizcloud.com:19530",
    token="user:password"
)

# update properties
properties = {"mmap.enabled": True}

client.alter_index_properties(
    collection_name="collection_name",
    index_name="my_vector", 
    properties = properties
)
```

