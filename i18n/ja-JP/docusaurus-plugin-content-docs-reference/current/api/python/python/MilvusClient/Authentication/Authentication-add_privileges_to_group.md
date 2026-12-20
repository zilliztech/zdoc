---
title: "add_privileges_to_group() | Python"
slug: /python/python/Authentication-add_privileges_to_group
sidebar_label: "add_privileges_to_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、指定した権限グループに権限を追加します。 | Python"
type: origin
token: shared-Authentication-add_privileges_to_group
displayed_sidebar: pythonSidebar

---

# add_privileges_to_group()

この操作は、指定した権限グループに権限を追加します。

## リクエスト構文\{#request-syntax}

```python
add_privileges_to_group(
    self,
    group_name: str,
    privileges: List[str],
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **group_name** (*str*)

    対象の権限グループの名前です。

- **privileges** (*List[str]*)

    追加する権限のリストです。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト期間です。

    これを None に設定すると、応答の受信時またはエラー発生時にこの操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この例外は、この操作中に何らかのエラーが発生した場合、特に指定したエイリアスが存在しない場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Create a privilege group
client.create_privilege_group(
    group_name="my_privilege_group"
)

client.add_privileges_to_group(
    group_name="my_privilege_group",
    privileges=["CreateDatabase", "DropDatabase"]
)
```
 
