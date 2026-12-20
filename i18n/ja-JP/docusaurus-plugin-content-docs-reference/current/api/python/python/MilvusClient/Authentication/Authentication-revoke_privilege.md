---
title: "revoke_privilege() | Python"
slug: /python/python/Authentication-revoke_privilege
sidebar_label: "revoke_privilege()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、特定のオブジェクトに対して以前にロールへ付与された権限を取り消します。このメソッドを使用すると、特定のリソースに対するロールのアクセスを制限できます。 | Python"
type: docx
token: QWmhdTWWao6UH4xnS0sc4WJfnzg
sidebar_position: 22
keywords: 
  - milvus ベクトルデータベース
  - milvus DB
  - milvus ベクトル DB
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - revoke_privilege()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# revoke_privilege()

この操作では、特定のオブジェクトに対して以前にロールへ付与された権限を取り消します。このメソッドを使用すると、特定のリソースに対するロールのアクセスを制限できます。

<Admonition type="info" icon="📘" title="Notes">

このメソッドは、以前の `revoke_privileges()`（複数形）に代わるものです。動作は同じです。

</Admonition>

## リクエスト構文\{#request-syntax}

```python
client.revoke_privilege(
    role_name: str,
    object_type: str,
    privilege: str,
    object_name: str,
    db_name: str = "",
    timeout: float = None
)
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    権限を取り消すロールの名前です。

- **object_type** (*str*)

    **[必須]**

    権限が付与されたオブジェクトの種類です。有効な値には `"Collection"`、`"Global"`、`"User"` があります。

- **privilege** (*str*)

    **[必須]**

    取り消す権限の名前です。サポートされている権限の完全なリストについては、Milvus のドキュメントを参照してください。

- **object_name** (*str*)

    **[必須]**

    権限が付与されたオブジェクトの名前です。指定した種類のすべてのオブジェクトを表すには、`"*"` を使用します。

- **db_name** (*str*)

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- **timeout** (*float* | *None*)

    この操作のタイムアウト期間です。これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点で、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    ロールが存在しない場合、権限が無効な場合、またはサーバーでエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a role and grant a privilege to it
client.create_role(role_name="read_only")
client.grant_privilege(
    role_name="read_only",
    object_type="Collection",
    privilege="Insert",
    object_name="my_collection"
)

# Revoke insert privilege on a collection from a role
client.revoke_privilege(
    role_name="read_only",
    object_type="Collection",
    privilege="Insert",
    object_name="my_collection"
)
```

