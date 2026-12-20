---
title: "revoke_privilege_v2() | Python"
slug: /python/python/Authentication-revoke_privilege_v2
sidebar_label: "revoke_privilege_v2()"
beta: false
added_since: v2.4.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、指定したロールから指定した権限または権限グループを取り消します。 | Python"
type: docx
token: WazKdTlcOoYoBWxIJEEc7gFMnfC
sidebar_position: 18
keywords: 
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - zilliz
  - zilliz cloud
  - クラウド
  - revoke_privilege_v2()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# revoke_privilege_v2()

この操作は、指定したロールから指定した権限または権限グループを取り消します。

## リクエスト構文\{#request-syntax}

```python
revoke_privilege_v2(
    self,
    role_name: str,
    privilege: str,
    collection_name: str,
    db_name: Optional[str] = None,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **role_name** (*str*)

    **[必須]**

    権限を取り消すロールの名前です。

- **privilege** (*str*)

    **[必須]**

    取り消す権限の名前です。 

    詳細については、[Users and Roles](https://milvus.io/docs/users_and_roles.md) ページの表にある **Privilege name** 列を参照してください。

- **collection_name** (*str*)

    **[必須]**

    コレクションの名前です。現在のデータベース内のすべてのコレクションに関する権限を取り消すには、このパラメーターを `*` に設定します。 

- **db_name** (*str*)

    データベースの名前です。 

    このパラメーターは省略可能です。このパラメーターを設定すると、権限の割り当てが指定したデータベース内に制限されます。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。 

    これを **None** に設定すると、何らかの応答が到着するか、何らかのエラーが発生した時点で、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合にスローされます。

- **BaseException**

    この例外は、この操作が失敗した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 1. Prepare a privilege group
client.create_privilege_group(
    group_name="my_privilege_group"
)

client.add_privileges_to_group(
    group_name="my_privilege_group",
    privileges=["CreateDatabase", "DropDatabase"]
) 

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Grant privileges
client.grant_privilege_v2(
    role_name="read_only",
    privilege="my_privilege_group",
    collection_name="*",
    db_name="*"
)

# 4. Revoke privileges
client.revoke_privilege_v2(
    role_name="read_only",
    privilege="my_privilege_group",
    collection_name="*",
    db_name="*"
)
```

