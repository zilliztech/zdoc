---
title: "list_ray_clusters() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_clusters
sidebar_label: "list_ray_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "检索项目和区域内调用方可见的 Ray 集群（GET /v2/ray/clusters）。 | Cloud"
sidebar_position: 242
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_clusters()

检索项目和区域内调用方可见的 Ray 集群（GET /v2/ray/clusters）。

## 请求语法\{#request-syntax}

```python
list_ray_clusters(
    project_id: str | None = None,
    region_id: str | None = None,
    states: str | None = None,
    owner_type: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    submitted_by_me: bool | None = None,
    requested_after: str | None = None,
    requested_before: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/ray/clusters`

**参数:**

- **project_id** (*str | None*) -

    要列出其 Ray 集群的 Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    要列出集群所在的云区域标识符（例如 `aws-us-west-2`）。
- **states** (*str | None*) -

    要包含的生命周期状态列表，以逗号分隔（例如 `RUNNING,SUCCEEDED`）。
- **owner_type** (*str | None*) -

    将结果限制为给定的所有者类型，`NOTEBOOK` 或 `PRINCIPAL`。
- **notebook_id** (*str | None*) -

    用于筛选结果的 Notebook 标识符。
- **search** (*str | None*) -

    作为不区分大小写的搜索应用的关键字筛选条件。
- **submitted_by_me** (*bool | None*) -

    启用后，仅返回当前用户提交的资源。
- **requested_after** (*str | None*) -

    请求时间戳的下界，以 ISO 8601 UTC 表示。
- **requested_before** (*str | None*) -

    请求时间戳的上限，以 ISO 8601 UTC 表示。
- **after_id** (*int | None*) -

    来自上一页的不透明分页游标（`nextAfterId`）；不能与 `page` 结合使用。
- **limit** (*int | None*) -

    每页返回的 Ray 集群记录的最大数量。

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

**分页:** 分页模式 `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**迭代:** `iter_ray_clusters(...)` walks every page of this operation — see [`iter_ray_clusters()`](./iter_ray_clusters.md).

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_clusters(limit=10)
```
