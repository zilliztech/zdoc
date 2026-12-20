---
title: "drop_user() | Python"
slug: /python/python/Authentication-drop_user
sidebar_label: "drop_user()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作はユーザーを削除します。 | Python"
type: docx
token: WtyZdeFKMoSv5exaYRxcPLCSndg
sidebar_position: 9
keywords: 
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - zilliz
  - zilliz cloud
  - クラウド
  - drop_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# drop_user()

この操作はユーザーを削除します。

## リクエスト構文\{#request-syntax}

```python
drop_user(
    user_name: str,
    timeout: Optional[float] = None
)
```

**パラメーター：**

- **user_name**（*str*）

    **[必須]**

    削除するユーザーの名前です。

- **timeout**（*float* | *None*）  

    この操作のタイムアウト期間です。 

    これを **None** に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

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

# 3. Drop the user
client.drop_user(user_name="user_1")
```

## 関連メソッド\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [list_users()](./Authentication-list_users)

- [update_password()](./Authentication-update_password)
