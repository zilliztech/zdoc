---
title: "grant_role() | Python"
slug: /python/python/Authentication-grant_role
sidebar_label: "grant_role()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、ユーザーにロールを付与します。 | Python"
type: docx
token: DsnpdZuDGo77TYxFuYvcDpOgnIf
sidebar_position: 12
keywords: 
  - ベクトルデータベース比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 低コストのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - grant_role()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# grant_role()

この操作は、ユーザーにロールを付与します。

## リクエスト構文\{#request-syntax}

```python
grant_role(
    user_name: str,
    role_name: str,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **user_name** (*str*)

    **[必須]**

    既存ユーザーの名前です。

- **role_name** (*str*)

    **[必須]**

    割り当てるロールの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。 

    **None** に設定すると、何らかの応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

- **BaseException**

    この操作が失敗した場合、この例外がスローされます。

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
```

