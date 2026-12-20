---
title: "list_roles() | Python"
slug: /python/python/Authentication-list_roles
sidebar_label: "list_roles()"
beta: false
added_since: v2.3.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、すべてのカスタムロールを一覧表示します。 | Python"
type: docx
token: MApVdDl17oU8OixzbMPcgceKnOh
sidebar_position: 14
keywords: 
  - 自然言語処理
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - zilliz
  - Zilliz Cloud
  - クラウド
  - list_roles()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_roles()

この操作は、すべてのカスタムロールを一覧表示します。

## リクエスト構文\{#request-syntax}

```python
list_roles(
    timeout: Optional[float] = None
) -> dict
```

**パラメーター：**

- **timeout** (*float* | *None*)  

    この操作のタイムアウト時間です。 

    これを **None** に設定すると、何らかの応答が到着したとき、またはエラーが発生したときに、この操作がタイムアウトすることを示します。

**戻り値の型：**

*list*

**戻り値：**

ロール名のリストです。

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

# 2. Create a role
client.create_role(role_name="read_only")

# 3. List all roles
client.list_roles()

# ['admin', 'public', 'read_only']
```

