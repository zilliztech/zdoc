---
title: "get_server_type() | Python"
slug: /python/python/Management-get_server_type
sidebar_label: "get_server_type()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この操作は、接続先の Milvus サーバーのタイプを返します。 | Python"
type: origin
token: shared-Management-get_server_type
displayed_sidebar: pythonSidebar

---

# get_server_type()

この操作は、接続先の Milvus サーバーのタイプを返します。

## リクエスト構文\{#request-syntax}

```python
client.get_server_type() -> str
```

**戻り値の型：**

*str*

**戻り値：**

サーバーのタイプです（例：`"milvus"` または `"zilliz"`）。

**例外：**

- **[MilvusException](./Exceptions-MilvusException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

server_type = client.get_server_type()
print(server_type)
```
