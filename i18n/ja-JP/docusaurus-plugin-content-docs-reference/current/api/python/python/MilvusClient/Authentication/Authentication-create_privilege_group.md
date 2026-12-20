---
title: "create_privilege_group() | Python"
slug: /python/python/Authentication-create_privilege_group
sidebar_label: "create_privilege_group()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作では、権限グループを作成します。 | Python"
type: origin
token: shared-Authentication-create_privilege_group
displayed_sidebar: pythonSidebar

---

# create_privilege_group()

この操作では、権限グループを作成します。

## リクエスト構文\{#request-syntax}

```python
create_privilege_group(
    self,
    group_name: str,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**パラメーター：**

- **group_name** (*str*)

    対象の権限グループの名前です。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト時間です。

    これを None に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、特に指定されたエイリアスが存在しない場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

# 1. Create a milvus client
client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

client.create_privilege_group(
    group_name="my_privilege_group"
)
```

