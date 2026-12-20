---
title: "stop() | Cloud"
slug: /cloud-sdk/services/spark/stop
sidebar_label: "stop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "关闭本地 SparkSession 并立即停止远程配套 Spark 集群。 | Cloud"
sidebar_position: 446
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stop()

关闭本地 SparkSession 并立即停止远程配套 Spark 集群。

Idempotent: returns ``StopStatus(state="STOP_STATE_NOT_FOUND", stopped=False, ...)``
when no active Spark companion cluster is running. Calling ``connect()`` afterwards
starts a fresh cluster (allowing a new CU size if desired).

## 请求语法\{#request-syntax}

```python
stop(
    interrupt: bool = True,
    rpc_timeout: float = 30,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> StopStatus
```

**参数:**

- **interrupt** (*bool*) -

    Interrupt running Spark statements when stopping or closing the session.
- **rpc_timeout** (*float*) -

    Timeout in seconds for gRPC calls.
- **target** (*str | None*) -

    Explicit gRPC target endpoint.
- **insecure** (*bool | None*) -

    Use an insecure (plaintext) gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Additional gRPC channel options as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates for TLS verification.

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

*StopStatus*

## 示例\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.stop()
```
