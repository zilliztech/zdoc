---
title: "get_server_type() | Python"
slug: /python/python/Management-get_server_type
sidebar_label: "get_server_type()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回所连接的 Milvus 服务器的类型。 | Python"
type: origin
token: shared-Management-get_server_type
displayed_sidebar: pythonSidebar

---

# get_server_type()

此操作返回所连接的 Milvus 服务器的类型。

## 请求语法\{#request-syntax}

```python
client.get_server_type() -> str
```

**返回类型：**

*str*

**返回：**

服务器类型，例如 `"milvus"` 或 `"zilliz"`。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

server_type = client.get_server_type()
print(server_type)
```
