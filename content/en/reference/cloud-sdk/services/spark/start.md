---
title: "start() | Cloud"
slug: /cloud-sdk/services/spark/start
sidebar_label: "start()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Explicitly start or ensure the caller's Spark cluster without opening a local SparkSession. | Cloud"
sidebar_position: 502
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# start()

Explicitly start or ensure the caller's Spark cluster without opening a local SparkSession.

Does not require PySpark installed locally. Direct-connect clusters stay running and accrue
billing until explicitly stopped via ``stop()``. Pass ``wait=False`` to return immediately
after the initial ``ComputeProxy/Prepare`` call.

## Request syntax\{#request-syntax}

```python
start(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
    wait: bool = True,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
) -> PrepareStatus
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -

    Driver compute units.
- **executor_cu** (*int | None*) -

    Executor compute units.
- **executor_count** (*int | None*) -

    Number of Spark executors.
- **use_gpu** (*bool*) -

    The `use_gpu` argument.
- **wait** (*bool*) -

    Wait for the operation to reach a terminal state.
- **rpc_timeout** (*float*) -

    Timeout in seconds for gRPC calls.
- **max_transient_unavailable** (*int*) -

    Maximum number of transient `UNAVAILABLE` retries while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback invoked with each `PrepareStatus` update.
- **target** (*str | None*) -

    Explicit gRPC target endpoint.
- **insecure** (*bool | None*) -

    Use an insecure (plaintext) gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Additional gRPC channel options as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates for TLS verification.

**TRANSPORT PARAMETERS:**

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

**RETURN TYPE:**

*PrepareStatus*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.start(wait=True)
```
