---
title: "bulk_import() | Python"
slug: /python/python/BulkImport-bulk_import
sidebar_label: "bulk_import()"
beta: false
added_since: Inherit
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此函数用于提交开源 Milvus 或 Zilliz Cloud 的批量导入任务。 | Python"
type: docx
token: HVwRdVSbAo2jUexpxmdczdqPnzh
sidebar_position: 1
keywords: 
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - bulk_import()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# bulk_import()

新增 project_id/region_id 路由以及项目 Database 的导入行为。

## 请求语法\{#request-syntax}

```python
# include-start milvus
bulk_import(
    url: str,
    collection_name: str,
    db_name: str = "",
    files: Optional[List[List[str]]] = None,
    api_key: str = "",
    verify: Optional[Union[bool, str]] = True,
    cert: Optional[Union[str, tuple]] = None,
    headers: Optional[Dict[str, str]] = None,
    **kwargs,
) -> requests.Response
# include-end
# include-start zilliz
bulk_import(
    url: str,
    collection_name: str,
    db_name: str = "",
    object_url: str = "",
    object_urls: Optional[List[List[str]]] = None,
    cluster_id: str = "",
    project_id: str = "",
    region_id: str = "",
    api_key: str = "",
    access_key: str = "",
    secret_key: str = "",
    token: str = "",
    volume_name: str = "",
    data_paths: Optional[List[List[str]]] = None,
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
**[必需]**
目标 Collection 的名称。

- **db_name** （*str*）
该值默认为 `""`。
目标 Database 的名称。

- **files** （*Optional[List[List[str]]]*）
该值默认为 `None`。
本地导入文件。每个嵌套列表包含一个 JSON 或 Parquet 文件，或一组相关的 NumPy 文件。

- **object_url** （*str*）
该值默认为 `""`。
要从对象存储导入的文件的对象 URL。此参数已弃用；请改用 **object_urls**。

- **object_urls** （*Optional[List[List[str]]]*）
该值默认为 `None`。
包含要导入数据的对象 URL。每个嵌套列表包含单个对象 URL 或文件夹。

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

- **access_key** （*str*）
该值默认为 `""`。
用于访问对象存储的访问密钥。

- **secret_key** （*str*）
该值默认为 `""`。
用于访问对象存储的私有密钥。

- **token** （*str*）
该值默认为 `""`。
用于访问对象存储的访问令牌，适用于短期凭据。

- **volume_name** （*str*）
该值默认为 `""`。
Zilliz Cloud 上要导入数据的存储卷名称。

- **data_paths** （*Optional[List[List[str]]]*）
该值默认为 `None`。
要从存储卷导入的文件路径。每个嵌套列表包含一个文件或文件夹路径。

- **verify** （*Optional[Union[bool, str]]*）
该值默认为 `True`。
TLS 验证设置。使用 `True` 通过默认信任存储进行验证，或提供 CA 证书路径。

- **cert** （*Optional[Union[str, tuple]]*）
该值默认为 `None`。
客户端证书路径，或用于双向 TLS 的证书和私钥对。

- **headers** （*Optional[Dict[str, str]]*）
该值默认为 `None`。
合并到请求中的额外 HTTP 标头；对于同名标头，调用方的值会覆盖 SDK 默认值。

    `pymilvus.bulk_writer.IDEMPOTENCY_KEY_HEADER` 常量（`"Idempotency-Key"`）可用作标头键。重试时传递相同的幂等键，会将请求解析到原始导入任务，而不是创建第二个导入任务。

- **kwargs** （*Any*）
转发到 HTTP 请求的其他选项。

**返回类型：**

*requests.Response*

**返回：**

批量导入 Endpoint 返回的 HTTP 响应。请检查 JSON 负载以获取所提交任务的标识符。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**
当服务器拒绝请求或 RPC 失败时抛出。请查看服务器错误消息，以了解确切的失败详情。

## 示例\{#example}

此示例将本地文件提交到 Milvus 服务器。

```python
# include-start milvus
from pymilvus.bulk_writer import bulk_import

response = bulk_import(
    url="YOUR_CLUSTER_ENDPOINT",
    api_key="YOUR_CLUSTER_TOKEN",
    collection_name="book_chunks",
    files=[["./data/part-0001.parquet"]],
)
print(response.json())
# include-end
# include-start zilliz
from pymilvus.bulk_writer import bulk_import

response = bulk_import(
    url="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    project_id="proj-xxxx",
    region_id="aws-us-west-2",
    collection_name="book_chunks",
    object_urls=[["s3://bucket/books/part-0001.parquet"]],
)
print(response.json())
# include-end
```
