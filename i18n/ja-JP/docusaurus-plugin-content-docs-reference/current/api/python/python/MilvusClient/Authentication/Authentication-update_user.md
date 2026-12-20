---
title: "update_user() | Python"
slug: /python/python/Authentication-update_user
sidebar_label: "update_user()"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、既存ユーザーの説明を更新します。 | Python"
type: docx
token: ScbQdPbi5obs0ex85uucaO2Mnzd
sidebar_position: 23
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - update_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# update_user()

この操作では、既存ユーザーの説明を更新します。

## リクエスト構文\{#request-syntax}

```python
client.update_user(
    user_name: str,
    description: str,
    timeout: Optional[float] = None
) -> None
```

**パラメーター：**

- **user_name** (*str*)

    **[必須]**

    既存ユーザーの名前です。

- **description** (*str*)

    **[必須]**

    ユーザーの新しい説明です。

- **timeout** (*float* | *None*)

    この操作のタイムアウト時間です。**None** に設定すると、何らかの応答が返るかエラーが発生した時点で、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

None

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a user
client.create_user(
    user_name="user_1",
    password="password"
)

client.update_user(
    user_name="user_1",
    description="Data engineer with full access",
)
```

## 関連メソッド\{#related-methods}

- [create_user()](./Authentication-create_user)

- [describe_user()](./Authentication-describe_user)

- [drop_user()](./Authentication-drop_user)

- [list_users()](./Authentication-list_users)
