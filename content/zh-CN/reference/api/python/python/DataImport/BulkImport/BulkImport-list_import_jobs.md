---
title: "list_import_jobs() | Python"
slug: /python/python/BulkImport-list_import_jobs
sidebar_label: "list_import_jobs()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此函数列出批量导入任务，支持可选的 Collection 和分页筛选条件。 | Python"
type: docx
token: N13hd7jVjoA6B1xlgwic2GKRn5f
sidebar_position: 3
keywords: 
  - 问答系统
  - 以 LLM 为评判者
  - 混合向量搜索
  - 视频去重
  - Zilliz
  - Zilliz Cloud
  - 云
  - list_import_jobs()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_import_jobs()

新增对 project_id 和 region_id 的筛选。

## 请求语法\{#request-syntax}

```python
# include-start milvus
list_import_jobs(
    url: str,
    collection_name: str = "",
    db_name: str = "",
    api_key: str = "",
    page_size: int = 10,
    current_page: int = 1,
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
list_import_jobs(
    url: str,
    collection_name: str = "",
    db_name: str = "",
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    page_size: int = 10,
    current_page: int = 1,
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

- **collection_name** （*str*）
该值默认为 `""`。
要列出其导入任务的 Collection 名称。

- **db_name** （*str*）
该值默认为 `""`。
要列出其导入任务的 Database 名称。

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

- **page_size** （*int*）
该值默认为 `10`。
每页最多返回的导入任务数。

- **current_page** （*int*）
该值默认为 `1`。
要返回的页码（从 1 开始计数）。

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

包含匹配导入任务和分页信息的 HTTP 响应。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时抛出。请查看服务器错误消息，以了解确切的失败详情。

## 示例\{#example}

此示例列出 Milvus 服务器中的导入任务。

```python
# include-start milvus
from pymilvus.bulk_writer import list_import_jobs

response = list_import_jobs(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    collection_name="book_chunks",
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import list_import_jobs

response = list_import_jobs(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
)
print(response.json())
# include-end
```
