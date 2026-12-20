---
title: "grant_privilege() | Python"
slug: /python/python/Authentication-grant_privilege
sidebar_label: "grant_privilege()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、ロールに権限を割り当てます。 | Python"
type: origin
token: shared-Authentication-grant_privilege
displayed_sidebar: pythonSidebar

---

# grant_privilege()

この操作は、ロールに権限を割り当てます。

## リクエスト構文\{#request-syntax}

```python
grant_privilege(
    role_name: str,
    object_type: str,
    privilege: str,
    object_name: str,
    db_name: Optional[str] = "",
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    権限を割り当てるロールの名前です。

- **object_type** (*str*)

    **[必須]**

    権限を割り当てる対象オブジェクトの種類です。

    指定可能な値は以下の通りです。

    - **Global**：システム全体のオブジェクトです。すべてのコレクション、ユーザー、またはシステム全体の設定に影響するアクションをユーザーが実行できるようにします。**object_type** を **Global** に設定する場合は、**object_name** をワイルドカード（**&ast;**）に設定します。これは、指定した種類のすべてのオブジェクトを表します。

    - **コレクション**：コレクション固有のオブジェクトです。特定のコレクション内で、インデックスの作成、データのロード、データの挿入または削除、データのクエリなどのアクションをユーザーが実行できるようにします。

    - **User**：ユーザー管理に関連するオブジェクトです。ユーザーがデータベースユーザーの認証情報やロールを管理できるようにします。たとえば、ユーザーの認証情報の更新やユーザー詳細の表示が可能です。

- **privilege** (*str*)

    **[必須]**

    割り当てる権限の名前です。

    詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある **Privilege name** 列を参照してください。

- **object_name** (*str*)

    **[必須]**

    アクセスを制御するオブジェクトの名前です。たとえば、オブジェクトの種類が **コレクション** の場合は、オブジェクト名はコレクションの名前です。オブジェクトの種類が **User** の場合は、オブジェクト名はデータベースユーザーの名前です。

    **object_type** を **Global** に設定する場合は、**object_name** をワイルドカード（**&ast;**）に設定します。これは、指定した種類のすべてのオブジェクトを表します。詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある Relevant API 列を参照してください。

- **db_name** (*str*)

    データベースの名前です。

    このパラメーターは省略可能です。このパラメーターを設定すると、権限の割り当てが指定したデータベース内に制限されます。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。

    **None** に設定すると、何らかの応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中にエラーが発生すると、この例外が発生します。

- **BaseException**

    この操作が失敗すると、この例外が発生します。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

read_only_privileges = [
  # DescribeCollection permission on all collections
  {"object_type": "Global", "object_name": "*", "privilege": "DescribeCollection"},
  # ShowCollections permission on all collections
  {"object_type": "Global", "object_name": "*", "privilege": "ShowCollections"},
  # Search permission on the specified \`quick_setup\` collection
  {"object_type": "Collection", "object_name": "quick_setup", "privilege": "Search"},
  # Query permission on all collections
  {"object_type": "Collection", "object_name": "*", "privilege": "Query"}
]  

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Grant privileges
for item in read_only_privileges:
    client.grant_privilege(
        role_name="read_only",
        object_type=item["object_type"],
        privilege=item["privilege"],
        object_name=item["object_name"]
    )
```
