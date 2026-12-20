---
title: "list_users() | Python"
slug: /python/python/Authentication-list_users
sidebar_label: "list_users()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、既存のすべてのユーザーの名前を一覧表示します。 | Python"
type: docx
token: EZ2YdBHoDoRTlxx91tscffm1nSb
sidebar_position: 15
keywords: 
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - list_users()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_users()

この操作は、既存のすべてのユーザーの名前を一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_users(
    timeout: Optional[float] = None
) -> List
```

**パラメーター：**

- **timeout**（*float* | *None*）  

    この操作のタイムアウト期間です。 

    これを **None** に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*list*

**戻り値：**

ユーザー名のリストです。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合に、この例外がスローされます。

- **BaseException**

    この操作が失敗した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# 2. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 3. List all users
client.list_users()

# ['root', 'user_1']
```

## 関連メソッド\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [update_password()](./Authentication-update_password)

