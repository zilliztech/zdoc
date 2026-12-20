---
title: "create_user() | Python"
slug: /python/python/Authentication-create_user
sidebar_label: "create_user()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作では、ユーザーを作成します。 | Python"
type: docx
token: EglSdm1jkozDSlxq6SEc4CRonVe
sidebar_position: 4
keywords: 
  - sentence transformers
  - レコメンダーシステム
  - 情報検索
  - 次元削減
  - zilliz
  - zilliz cloud
  - クラウド
  - create_user()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_user()

この操作では、ユーザーを作成します。

## リクエスト構文\{#request-syntax}

```python
create_user(
    user_name: str,
    password: str,
    timeout: Optional[float] = None,
    description: Optional[str] = None,
    **kwargs
)
```

**パラメーター：**

- **user_name**（*str*）

    **[必須]**

    作成するユーザーの名前です。

- **password**（*str*）

    **[必須]**

    作成するユーザーのパスワードです。

- **description**（*Optional[str]*）

    作成するユーザーの説明です。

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
```

