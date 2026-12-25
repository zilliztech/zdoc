---
title: "create_import_job() | Cloud"
slug: /cloud-sdk/services/imports/create_import_job
sidebar_label: "create_import_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过向 `/v2/vectordb/jobs/import/create` 发送 `POST` 请求来创建导入任务。 | Cloud"
sidebar_position: 117
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_import_job()

通过向 `/v2/vectordb/jobs/import/create` 发送 `POST` 请求来创建导入任务。

## 请求语法\{#request-syntax}

```python
create_import_job(
    idempotency_key: str | None = None,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    partition_name: str | None = None,
    object_url: str | None = None,
    object_urls: list[list[str]] | None = None,
    access_key: str | None = None,
    secret_key: str | None = None,
    token: str | None = None,
    inner_call: bool | None = None,
    options: Mapping[str, Any] | None = None,
    stage_name: str | None = None,
    volume_name: str | None = None,
    data_paths: list[list[str]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** 同一操作见 RESTful API 参考： [RESTful API](/reference/restful) — `POST /v2/vectordb/jobs/import/create`

**参数:**

- **idempotency_key** (*str | None*) -

    用于标识该请求的幂等键。
- **cluster_id** (*str | None*) -

    导入任务的集群标识符。
- **project_id** (*str | None*) -

    Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **db_name** (*str | None*) -

    导入任务的数据库名称。
- **collection_name** (*str | None*) -

    导入任务的集合名称。
- **partition_name** (*str | None*) -

    标识分区的名称。
- **object_url** (*str | None*) -

    待导入对象的 URL。
- **object_urls** (*list[list[str]] | None*) -

    待导入的对象 URL 分组，以列表形式提供。
- **access_key** (*str | None*) -

    用于授权访问源对象的访问密钥。
- **secret_key** (*str | None*) -

    用于访问源对象的秘密密钥。
- **token** (*str | None*) -

    用于访问源对象的会话令牌。
- **inner_call** (*bool | None*) -

    指示该请求是否为内部服务调用。
- **options** (*Mapping[str, Any] | None*) -

    导入的其他选项。
- **stage_name** (*str | None*) -

    用于导入的 stage 名称。
- **volume_name** (*str | None*) -

    用于导入的 Volume 名称。
- **data_paths** (*list[list[str]] | None*) -

    要从 stage 或 Volume 导入的数据文件路径，以列表的列表形式提供。

**传输层参数:**

传输关键字参数未在上方参数列表中列出；方法签名显示了该方法接受哪些参数。

- **extra_query** (*Mapping[str, Any] | None*) -

    合并到请求查询中的额外查询字符串参数。对于区域平面操作，与客户端的 `project_id` 或 `region_id` 冲突的值会引发 `ContextMismatchError`。
- **extra_body** (*Mapping[str, Any] | None*) -

    在发送请求体的操作中，合并到请求体中的额外 JSON 体字段。
- **extra_headers** (*Mapping[str, str] | None*) -

    合并到请求头中的额外 HTTP 头。
- **return_raw** (*bool*) -

    返回完整响应信封（`code` 和 `data`），而不是解包后的 `data` 负载。`iter_*` 辅助方法不接受此参数。
- **timeout** (*float | tuple[float, float] | None*) -

    请求超时时间（秒）（`(connect, read)` 元组或单个值）；在连接辅助方法上，它会传递给底层客户端。`None` 使用客户端默认值（HTTP 为 `(10.0, 60.0)`；SSE 请求默认为 `(10.0, 310.0)`）。在同样接受 `poll_interval` 的轮询辅助方法上，`timeout` 限制总等待时间，而 `request_timeout` 限制每个 HTTP 请求。
- **max_pages** (*int*) -

    `iter_*` 辅助方法遍历的最大页数。
- **poll_interval** (*float*) -

    在等待终止状态的辅助方法上，状态轮询之间的延迟秒数。
- **stream** (*bool*) -

    在流式方法上请求流式响应。

HTTP `GET` 请求在超时、连接错误以及 HTTP `500`/`502`/`503`/`504` 时最多重试 3 次，采用指数退避（`0.5s`、`1.0s`）；其他方法不会自动重试。

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.imports.create_import_job()
```
