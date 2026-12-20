---
title: "get_server_version() | Python"
slug: /python/python/Management-get_server_version
sidebar_label: "get_server_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此操作返回所连接的 Milvus 服务器的版本字符串。还可选择返回详细的服务器信息，包括构建时间、Git 提交和部署模式。 | Python"
type: origin
token: shared-Management-get_server_version
displayed_sidebar: pythonSidebar

---

# get_server_version()

此操作返回所连接的 Milvus 服务器的版本字符串。还可选择返回详细的服务器信息，包括构建时间、Git 提交和部署模式。

## 请求语法\{#request-syntax}

```python
client.get_server_version(
    timeout: float = None,
    detail: bool = False
) -> Union[str, dict]
```

**参数：**

- **timeout** （*float* | *None*）

    此操作的超时时长。将其设置为 **None** 表示当收到任意响应或发生错误时，此操作即超时。

- **detail** （*bool*）

    如果为 **True**，则以字典形式返回详细的服务器信息。该值默认为 **False**。

**返回类型：**

*str* | *dict*

**返回：**

当 `detail=False` 时，返回版本字符串（例如 `"2.6.6"`）。当 `detail=True` 时，返回一个包含 `version`、`build_time`、`git_commit`、`go_version` 和 `deploy_mode` 的字典。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN"
)

# Get version string
version = client.get_server_version()
print(version)  # "2.6.6"

# Get detailed server info
info = client.get_server_version(detail=True)
print(info)
```
