---
title: "abort_import() | Python"
slug: /python/python/BulkImport-abort_import
sidebar_label: "abort_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "作为两阶段提交（2PC）流程的一部分中止导入任务，并丢弃已导入的数据。 | Python"
type: origin
token: shared-BulkImport-abort_import
displayed_sidebar: pythonSidebar

---

# abort_import()

作为两阶段提交（2PC）流程的一部分中止导入任务，并丢弃已导入的数据。

## 请求语法\{#request-syntax}

```python
abort_import(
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
要中止的导入任务的 ID。

- **cluster_id** （*str*）
该值默认为 `""`。
Zilliz Cloud 上 Milvus 实例的 ID。

- **project_id** （*str*）
该值默认为 `""`。
Zilliz Cloud 上项目的 ID，用于项目 Database。

- **region_id** （*str*）
该值默认为 `""`。
Zilliz Cloud 上区域的 ID，用于项目 Database。

- **api_key** （*str*）
该值默认为 `""`。

    Milvus 身份验证令牌，例如 `root:Milvus`。

- **db_name** （*str*）
该值默认为 `""`。
在 `DB-Name` 标头中发送的 Database 名称，用于基于角色的访问控制。

- **verify** （*Optional[Union[bool, str]]*）
该值默认为 `True`。
TLS 验证设置。使用 `True` 通过默认信任存储进行验证，或提供 CA 证书路径。

- **cert** （*Optional[Union[str, tuple]]*）
该值默认为 `None`。
客户端证书路径，或用于双向 TLS 的证书和私钥对。

- **headers** （*Optional[Dict[str, str]]*）
该值默认为 `None`。
合并到请求中的额外 HTTP 标头；对于同名标头，调用方的值会覆盖 SDK 默认值。

- **kwargs** （*Any*）
转发到 HTTP 请求的其他选项。

**返回类型：**

*requests.Response*

**返回：**

导入中止 Endpoint 返回的 HTTP 响应。请检查 JSON 负载以获取中止结果。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时抛出。请查看服务器错误消息，以了解确切的失败详情。

## 示例\{#example}

此示例中止一个导入任务。

```python
from pymilvus.bulk_writer import abort_import

response = abort_import(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    job_id="job-123",
)
print(response.json())
```
