---
title: "iter_spark_applications() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_spark_applications
sidebar_label: "iter_spark_applications()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过迭代后续页面，获取 list_spark_applications 中的每一项。 | Cloud"
sidebar_position: 228
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_spark_applications()

通过迭代后续页面，获取 list_spark_applications 中的每一项。

## 请求语法\{#request-syntax}

```python
iter_spark_applications(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**参数:**

- **project_id** (*str | None*) -

    Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **states** (*str | None*) -

    要匹配的生命周期状态，以逗号分隔列表的形式提供（例如 `RUNNING,SUCCEEDED`）。
- **owner_type** (*str | None*) -

    按所有者类型筛选结果，取值为 `NOTEBOOK` 或 `PRINCIPAL`。
- **notebook_id** (*str | None*) -

    Notebook 标识符。
- **search** (*str | None*) -

    不区分大小写的关键词筛选。
- **submitted_by_me** (*bool | None*) -

    将结果限制为当前用户提交的资源。
- **requested_after** (*str | None*) -

    请求时间戳的下界，采用 ISO 8601 UTC 格式。
- **requested_before** (*str | None*) -

    应用于请求时间戳的上界，采用 ISO 8601 UTC 格式。
- **after_id** (*int | None*) -

    来自上一页的不透明分页游标（`nextAfterId`）；请勿将其与 `page` 同时使用。
- **limit** (*int | None*) -

    限制返回的条目数量。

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

*Iterator[dict[str, Any]]*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.notebooks.iter_spark_applications(limit=10):
        print(item)
```
