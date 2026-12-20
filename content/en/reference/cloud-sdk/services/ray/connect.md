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
description: "Prepare the Ray cluster via ComputeProxy/Prepare (with 50ms version pre-flight) and connect via ray.init(). | Cloud"
sidebar_position: 435
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Prepare the Ray cluster via ComputeProxy/Prepare (with 50ms version pre-flight) and connect via ray.init().

To select a fixed cluster size, supply worker_cu (1, 2, 4, or 8) and worker_count.
head_cu defaults to worker_cu. Omit all three to use the service default.
Exiting a ``with client.ray.connect() as ray_ctx:`` block only disconnects the local Ray
Client session (preserving the warm remote cluster); use ``client.ray.cluster()`` to
stop the remote companion cluster automatically on exit.

## Request syntax\{#request-syntax}

```python
connect(
    head_cu: int | None = None,
    worker_cu: int | None = None,
    worker_count: int | None = None,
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

    Ray head compute units.
- **worker_cu** (*int | None*) -

    Ray worker compute units.
- **worker_count** (*int | None*) -

    Number of Ray workers.
- **rpc_timeout** (*float*) -

    Timeout in seconds for gRPC calls.
- **max_transient_unavailable** (*int*) -

    Maximum number of transient `UNAVAILABLE` retries while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback invoked with each `PrepareStatus` update.
- **reconnect_grace_period** (*int | None*) -

    Ray Client reconnect grace period in seconds.
- **force_rebuild** (*bool*) -

    Force the compute cluster to rebuild.
- **target** (*str | None*) -

    Explicit gRPC target endpoint.
- **insecure** (*bool | None*) -

    Use an insecure (plaintext) gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Additional gRPC channel options as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates for TLS verification.
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    Additional gRPC metadata key/value pairs sent with Ray Client requests.
- **ray_init_kwargs** -

    Additional keyword arguments passed to `ray.init()`.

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
