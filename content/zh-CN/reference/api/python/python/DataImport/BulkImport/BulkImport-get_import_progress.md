---
title: "get_import_progress() | Python"
slug: /python/python/BulkImport-get_import_progress
sidebar_label: "get_import_progress()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此函数返回批量导入作业的当前状态。 | Python"
type: docx
token: CNQIdgQvXoux0KxpXHxca8EMnjg
sidebar_position: 2
keywords: 
  - 向量嵌入
  - 向量存储
  - 开源向量数据库
  - 向量索引
  - zilliz
  - zilliz cloud
  - 云
  - get_import_progress()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# get_import_progress()

新增 project_id、region_id、db_name 和 DB-Name 标头行为。

## 请求语法\{#request-syntax}

```python
# include-start milvus
get_import_progress(
    url: str,
    job_id: str,
    api_key: str = "",
    db_name: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
get_import_progress(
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
# include-end
```

**参数：**

- **url** （*str*）
**[必需]**

    Milvus 服务器 Endpoint，例如 `http://localhost:19530`。

- **job_id** （*str*）
**[必需]**
要检查的导入作业的 ID。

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
转发给 HTTP 请求的额外选项。

**返回类型：**

*requests.Response*

**返回：**

包含当前批量导入作业的状态和进度的 HTTP 响应。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息以获取确切的失败详情。

## 示例\{#example}

此示例从 Milvus 服务器获取导入进度。

```python
# include-start milvus
from pymilvus.bulk_writer import get_import_progress

response = get_import_progress(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    job_id="job-123",
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import get_import_progress

response = get_import_progress(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
    job_id="job-123",
)
print(response.json())
# include-end
```
