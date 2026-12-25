---
title: "run() | Cloud"
slug: /cloud-sdk/services/ray/run
sidebar_label: "run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "将 Python 函数作为集群侧 Ray 驱动任务执行，在 Ray 头节点上 `num_cpus` 默认为 `0`。 | Cloud"
sidebar_position: 437
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run()

将 Python 函数作为集群侧 Ray 驱动任务执行，在 Ray 头节点上 `num_cpus` 默认为 `0`。

## 请求语法\{#request-syntax}

```python
run(
    fn: Callable[..., _R],
    num_cpus: float = 0,
    **kwargs,
) -> _R
```

**参数:**

- **fn** (*Callable[..., _R]*) -

    **[REQUIRED]**

    Function to execute as a cluster-side Ray driver task.
- **num_cpus** (*float*) -

    Number of CPUs reserved for the Ray driver task (defaults to 0, the Ray head).
- **kwargs** -

    Additional keyword arguments forwarded to the underlying client or operation.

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

*_R*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.run(lambda: "hello from Ray", num_cpus=0)
```
