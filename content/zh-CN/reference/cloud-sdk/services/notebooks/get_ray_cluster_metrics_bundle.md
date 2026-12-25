---
title: "get_ray_cluster_metrics_bundle() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_metrics_bundle
sidebar_label: "get_ray_cluster_metrics_bundle()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "在单个请求中检索 Ray 集群的多条按 Pod 划分的遥测序列（GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/metrics/bundle）。 | Cloud"
sidebar_position: 205
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_metrics_bundle()

在单个请求中检索 Ray 集群的多条按 Pod 划分的遥测序列（GET /v2/ray/clusters/\{rayJobId\}/ray-history/metrics/bundle）。

## 请求语法\{#request-syntax}

```python
get_ray_cluster_metrics_bundle(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    start: int | None = None,
    end: int | None = None,
    metrics: list[str] | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API 操作: `GET /v2/ray/clusters/{rayJobId}/ray-history/metrics/bundle`

**参数:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Ray job.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **start** (*int | None*) -

    Start timestamp in UTC epoch milliseconds.
- **end** (*int | None*) -

    End timestamp in UTC epoch milliseconds.
- **metrics** (*list[str] | None*) -

    Metric names to return.
- **step_seconds** (*int | None*) -

    Metrics step interval in seconds.

**传输层参数:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**返回类型:**

*Any*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.get_ray_cluster_metrics_bundle(ray_job_id="rayjob-xxxxxxxx")
```
