---
title: "remove_privileges_from_group() | Python"
slug: /python/python/Authentication-remove_privileges_from_group
sidebar_label: "remove_privileges_from_group()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"この操作は、指定した権限をグループから削除します。 | Python"
type: docx
token: Vm7vddGfYo6dYsxJi1Ycjuycnad
sidebar_position: 16
keywords: 
  - milvus とは
  - milvus データベース
  - milvus lite
  - milvus ベンチマーク
  - zilliz
  - zilliz cloud
  - クラウド
  - remove_privileges_from_group()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# remove_privileges_from_group()

この操作は、指定した権限をグループから削除します。

## リクエスト構文\{#request-syntax}

```python
remove_privileges_from_group(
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

    削除する権限のリストです。

- **timeout** (*Optional[float]*)

    この操作のタイムアウト期間です。

    これを None に設定すると、何らかの応答が到着した場合または何らかのエラーが発生した場合に、この操作がタイムアウトすることを示します。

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

# Create a privilege group and add privileges to it
client.create_privilege_group(
    group_name="my_privilege_group"
)
client.add_privileges_to_group(
    group_name="my_privilege_group",
    privileges=["CreateDatabase", "DropDatabase"]
)

client.remove_privileges_from_group(
    group_name="my_privilege_group",
    privileges=["CreateDatabase", "DropDatabase"]
)
```

