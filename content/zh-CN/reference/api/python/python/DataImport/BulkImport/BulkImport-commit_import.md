---
title: "commit_import() | Python"
slug: /python/python/BulkImport-commit_import
sidebar_label: "commit_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在两阶段提交（2PC）流程中提交导入任务，使导入的数据可见。 | Python"
type: origin
token: shared-BulkImport-commit_import
displayed_sidebar: pythonSidebar

---

# commit_import()

在两阶段提交（2PC）流程中提交导入任务，使导入的数据可见。

## 请求语法\{#request-syntax}

```python
commit_import(
    url: str,
    job_id: str,
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    db_name: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
```

**参数：**

- **url** （*str*）
**[必需]**
Milvus 服务器 Endpoint，例如 `http://localhost:19530`。

- **job_id** （*str*）
**[必需]**
要提交的导入任务的 ID。

- **cluster_id** （*str*）
该值默认为 `""`。
Zilliz Cloud 上 Milvus 实例的 ID。

- **project_id** （*str*）
该值默认为 `""`。
用于项目 Database 的 Zilliz Cloud 项目 ID。

- **region_id** （*str*）
该值默认为 `""`。
用于项目 Database 的 Zilliz Cloud 区域 ID。

- **api_key** （*str*）
该值默认为 `""`。

    Milvus 身份验证令牌，例如 `root:Milvus`。

- **db_name** （*str*）
该值默认为 `""`。
用于基于角色的访问控制的 Database 名称，在 `DB-Name` 请求头中发送。

- **verify** （*Optional[Union[bool, str]]*）
该值默认为 `True`。
TLS 验证设置。使用 `True` 通过默认信任库进行验证，或提供 CA 证书路径。

- **cert** （*Optional[Union[str, tuple]]*）
该值默认为 `None`。
客户端证书路径，或用于双向 TLS 的证书和私钥对。

- **headers** （*Optional[Dict[str, str]]*）
该值默认为 `None`。
合并到请求中的额外 HTTP 请求头；对于相同名称，调用方的值会覆盖 SDK 默认值。

- **kwargs** （*Any*）
转发到 HTTP 请求的其他选项。

**返回类型：**

*requests.Response*

**返回：**

由导入提交 Endpoint 返回的 HTTP 响应。请检查 JSON 负载以获取提交结果。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时，将引发此异常。请检查服务器错误消息以获取确切的失败详情。

## 示例\{#example}

此示例提交一个已完成的导入任务。

```python
from pymilvus.bulk_writer import commit_import

response = commit_import(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    job_id="job-123",
)
print(response.json())
```
