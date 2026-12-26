---
title: "prepare() | Cloud"
slug: /cloud-sdk/services/ray/prepare
sidebar_label: "prepare()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Invoke ComputeProxy/Prepare(ENGINE_RAY) with version pre-flight checks and poll until READY. | Cloud"
sidebar_position: 436
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# prepare()

Invoke ComputeProxy/Prepare(ENGINE_RAY) with version pre-flight checks and poll until READY.

## Request syntax\{#request-syntax}

```python
prepare(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    use_gpu: bool = False,
    client_python_version: str | None = None,
    client_engine_version: str | None = None,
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

- **head_cu** (*int | None*) -

    Number of compute units for the Ray head.
- **worker_cu** (*int | None*) -

    Compute units allocated to Ray workers.
- **worker_count** (*int | None*) -

    Number of Ray workers requested for the cluster.
- **use_gpu** (*bool*) -

    The `use_gpu` argument.
- **client_python_version** (*str | None*) -

    Python version of the client, used for compatibility pre-flight checks.
- **client_engine_version** (*str | None*) -

    Engine version of the client, used for compatibility pre-flight checks.
- **wait** (*bool*) -

    Wait for the operation to reach a terminal state.
- **rpc_timeout** (*float*) -

    Timeout, in seconds, applied to gRPC calls.
- **max_transient_unavailable** (*int*) -

    Cap on transient `UNAVAILABLE` retries while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback called with every `PrepareStatus` update.
- **target** (*str | None*) -

    Explicitly provided gRPC endpoint to target.
- **insecure** (*bool | None*) -

    Whether to use a plaintext, insecure gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Extra gRPC channel options, supplied as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used to verify TLS.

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
    result = client.ray.prepare(
        head_cu=1,
        worker_cu=2,
        worker_count=2,
    )
```
