---
title: "revoke_role() | Python"
slug: /python/python/Authentication-revoke_role
sidebar_label: "revoke_role()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、ユーザーに割り当てられたロールを取り消します。 | Python"
type: docx
token: JJOId59ePoMLefxz1ChcBZ6inOh
sidebar_position: 19
keywords: 
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - revoke_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# revoke_role()

この操作は、ユーザーに割り当てられたロールを取り消します。

## リクエスト構文\{#request-syntax}

```python
revoke_role(
    user_name: str,
    role_name: str,
    timeout: Optional[float] = None
) -> None
```

**パラメーター:**

- **user_name** (*str*)

    **[必須]**

    既存ユーザーの名前です。

- **role_name** (*str*)

    **[必須]**

    取り消すロールの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。

    **None** に設定すると、応答が到着するかエラーが発生した時点で、この操作がタイムアウトすることを示します。

**戻り値の型:**

*NoneType*

**戻り値:**

None

**例外:**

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

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 4. Grant the role to the user
client.grant_role(user_name="user_1", role_name="read_only")

# 5. Revoke the role from the user
client.revoke_role(user_name="user_1", role_name="read_only")
```

