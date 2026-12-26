---
title: "connect() | Cloud"
slug: /cloud-sdk/services/ray/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepare the Ray cluster through ComputeProxy/Prepare with a 50ms version pre-flight, then establish the connection via ray.init(). | Cloud"
sidebar_position: 435
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Prepare the Ray cluster through ComputeProxy/Prepare with a 50ms version pre-flight, then establish the connection via ray.init().

To use a fixed cluster size, pass worker_cu (1, 2, 4, or 8) together with worker_count. If head_cu is not specified, it defaults to worker_cu; omit all three arguments to use the service default. Leaving a ``with client.ray.connect() as ray_ctx:`` block disconnects only the local Ray Client session and keeps the remote cluster warm. To stop the remote companion cluster automatically on exit, use ``client.ray.cluster()``.

## Request syntax\{#request-syntax}

```python
connect(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
    use_gpu: bool = False,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    reconnect_grace_period: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    _metadata: Sequence[tuple[str, str]] | None = None,
    **ray_init_kwargs,
) -> ClientContext
```

**PARAMETERS:**

- **head_cu** (*int | None*) -

    Number of compute units for the Ray head.
- **worker_cu** (*int | None*) -

    Compute units to allocate to Ray workers.
- **worker_count** (*int | None*) -

    Number of Ray worker nodes in the cluster.
- **use_gpu** (*bool*) -

    The `use_gpu` argument.
- **rpc_timeout** (*float*) -

    Per-call timeout, in seconds, applied to gRPC requests.
- **max_transient_unavailable** (*int*) -

    Maximum count of transient `UNAVAILABLE` retries while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback that receives a `PrepareStatus` object on every stage update.
- **reconnect_grace_period** (*int | None*) -

    Grace period, in seconds, that the Ray Client allows for reconnecting.
- **force_rebuild** (*bool*) -

    Force a rebuild of the compute cluster.
- **target** (*str | None*) -

    gRPC target endpoint to connect to, specified explicitly.
- **insecure** (*bool | None*) -

    Connect over an insecure, plaintext gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Additional gRPC channel options supplied as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used to verify TLS connections.
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    Additional gRPC metadata key/value pairs attached to Ray Client requests.
- **ray_init_kwargs** -

    Extra keyword arguments forwarded to `ray.init()` when establishing the Ray Client session.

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

*ClientContext*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [ray] extra: pip install "zilliz-sdk[ray]"
    result = client.ray.connect(
        worker_cu=2,
        worker_count=2,
    )
```
