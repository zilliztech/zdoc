---
title: "update_password() | Python"
slug: /python/python/Authentication-update_password
sidebar_label: "update_password()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、特定のユーザーのパスワードを更新します。 | Python"
type: docx
token: ZbGcdPeOZoyFpPxfKwnclTv5ncf
sidebar_position: 20
keywords: 
  - エージェント型 RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - NN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - update_password()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# update_password()

この操作では、特定のユーザーのパスワードを更新します。

## リクエスト構文\{#request-syntax}

```python
update_password(
    user_name: str,
    old_password: str,
    new_password: str,
    reset_connection: Optional[bool] = False,
    timeout: Optional[float] = None,
    description: Optional[str] = None,
    **kwargs,
)
```

**パラメーター：**

- **user_name** (*str*)

    **[必須]**

    既存のユーザーの名前です。

- **old_password** (*str*)

    **[必須]**

    ユーザーの元のパスワードです。

- **new_password** (*str*)

    **[必須]**

    ユーザーの新しいパスワードです。

- **reset_connection** (*bool*)

    新しい認証情報を使用して接続をリセットするかどうかを指定します。

- **description** (*Optional[str]*)

    ユーザーの新しい説明です。

- **timeout** (*float* | *None*)  

    この操作のタイムアウト期間です。 

    **None** に設定すると、何らかの応答が到着したとき、または何らかのエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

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

# 3. Change the password
client.update_password(
    user_name="user_1",
    old_password="P@ssw0rd",
    new_password="NewP@ssw0rd"
)
```

## 関連メソッド\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)

