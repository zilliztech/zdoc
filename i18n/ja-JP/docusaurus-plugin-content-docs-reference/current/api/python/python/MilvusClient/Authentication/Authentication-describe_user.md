---
title: "describe_user() | Python"
slug: /python/python/Authentication-describe_user
sidebar_label: "describe_user()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、特定のユーザーの詳細を取得します。 | Python"
type: docx
token: M1KhdfoEDokSUIxwB8fcKBeMn2b
sidebar_position: 6
keywords: 
  - Milvus とは
  - Milvus データベース
  - Milvus Lite
  - Milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - describe_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# describe_user()

この操作では、特定のユーザーの詳細を取得します。

## リクエスト構文\{#request-syntax}

```python
describe_user(
    user_name: str,
    timeout: Optional[float] = None
) -> Dict
```

**パラメーター：**

- **user_name** (*str*)

    **[必須]**

    詳細を取得するユーザーの名前です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。 

    **None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*dict*

**戻り値：**

指定したユーザーの詳細情報を含む辞書です。

```python
# {
#       'user_name': str, 
#       'roles': tuple
# }
```

- **user_name** (*str*)

    指定したユーザーの名前です。

- **roles** (*tuple*)

    指定したユーザーに付与されたロールです。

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

# 2. Create a role
client.create_role(role_name="read_only")

# 3. Create a user
client.create_user(user_name="user_1", password="P@ssw0rd")

# 4. Grant the role to the user
client.grant_role(user_name="user_1", role_name="read_only")

# 5. Describe the user
client.describe_user(user_name="user_1")

# {'user_name': 'user_1', 'roles': ('read_only',)}
```

## 関連メソッド\{#related-methods}

- [create_user()](./Authentication-create_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)

- [update_password()](./Authentication-update_password)

