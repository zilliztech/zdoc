---
title: "get_spark_application_metrics() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_metrics
sidebar_label: "get_spark_application_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `GET /v2/spark/applications/{applicationId}/spark-history/metrics` 获取 Spark 应用程序每个 Pod 的 Spark CPU 核心数或工作集内存字节数。 | Cloud"
sidebar_position: 210
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_metrics()

通过 `GET /v2/spark/applications/{applicationId}/spark-history/metrics` 获取 Spark 应用程序每个 Pod 的 Spark CPU 核心数或工作集内存字节数。

## 请求语法\{#request-syntax}

```python
get_spark_application_metrics(
    application_id: str,
    start: int,
    end: int,
    metric: str,
    project_id: str | None = None,
    region_id: str | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/spark/applications/{applicationId}/spark-history/metrics`

**参数:**

- **application_id** (*str*) -

    **[REQUIRED]**

    请求指标所对应的 Spark 应用程序的标识符。
- **start** (*int*) -

    **[REQUIRED]**

    所查询时间范围的起始时间，以 UTC 纪元时间戳（毫秒）表示。
- **end** (*int*) -

    **[REQUIRED]**

    查询时间范围的结束时间，以 UTC 纪元毫秒时间戳表示。
- **metric** (*str*) -

    **[REQUIRED]**

    要查询的指标名称，例如 `CPU_CORES` 或 `MEMORY_BYTES`。
- **project_id** (*str | None*) -

    Zilliz Cloud 项目标识符。
- **region_id** (*str | None*) -

    云区域标识符，例如 `aws-us-west-2`。
- **step_seconds** (*int | None*) -

    指标的步长间隔，单位为秒。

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
    result = client.notebooks.get_spark_application_metrics(
        application_id="app-xxxxxxxx",
        start=1700000000000,
        end=1700000600000,
        metric="CPU_CORES",
    )
```
