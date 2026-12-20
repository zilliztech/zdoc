---
title: "use_database() | Python"
slug: /python/python/Database-use_database
sidebar_label: "use_database()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、クライアントが使用するデータベースを別のデータベースに切り替えます。以降の操作では、指定したデータベースが使用されます。このメソッドは、切り替える前にデータベースが存在することを検証します。 | Python"
type: docx
token: Y78mdDHzuoSOXoxMkUTcxF0nnWh
sidebar_position: 8
keywords: 
  - Faiss ベクトルデータベース
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - use_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# use_database()

この操作は、クライアントが使用するデータベースを別のデータベースに切り替えます。以降の操作では、指定したデータベースが使用されます。このメソッドは、切り替える前にデータベースが存在することを検証します。

<Admonition type="info" icon="📘" title="Notes">

これは、[`using_database()`](./Database-using_database) のエイリアスメソッドです。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.use_database(
    db_name: str
)
```

**パラメーター:**

- **db_name** (*str*)

    **[必須]**

    切り替え先のデータベースの名前です。

**戻り値の型:**

*NoneType*

**戻り値:**

None

**例外:**

- **[MilvusException](./Exceptions-MilvusException)**

    データベースが存在しない場合（エラーコード 800）に、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a database if it does not exist
if "my_database" not in client.list_databases():
    client.create_database(db_name="my_database")

# Switch to the database
client.use_database(db_name="my_database")

# Subsequent operations will use "my_database"
collections = client.list_collections()
```
