---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/ray/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Context manager that connects to Ray and invokes stop() when the context exits. | Cloud"
sidebar_position: 434
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

Context manager that connects to Ray and invokes stop() when the context exits.

Choose this when a complete Ray phase should terminate the remote companion cluster as soon as the ``with`` block exits, which stops billing. To explore interactively while keeping the remote cluster warm across cells, use ``connect()`` instead.

## Request syntax\{#request-syntax}

```python
cluster(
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
) -> Iterator[ClientContext]
```

**PARAMETERS:**

- **head_cu** (*int | None*) -

    Number of compute units allocated to the Ray head.
- **worker_cu** (*int | None*) -

    Compute units for a Ray worker.
- **worker_count** (*int | None*) -

    Number of workers in the Ray cluster.
- **use_gpu** (*bool*) -

    The `use_gpu` argument.
- **rpc_timeout** (*float*) -

    Timeout, in seconds, applied to gRPC calls.
- **max_transient_unavailable** (*int*) -

    Maximum number of retries for transient `UNAVAILABLE` errors while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback that receives each `PrepareStatus` update.
- **reconnect_grace_period** (*int | None*) -

    Ray Client reconnection grace period, expressed in seconds.
- **force_rebuild** (*bool*) -

    Whether to force a rebuild of the compute cluster.
- **target** (*str | None*) -

    Endpoint of the gRPC target, provided explicitly.
- **insecure** (*bool | None*) -

    Whether to use an insecure, plaintext gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Extra gRPC channel options, provided as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used when verifying TLS.
- **_metadata** (*Sequence[tuple[str, str]] | None*) -

    Extra gRPC metadata key/value pairs included with Ray Client requests.
- **ray_init_kwargs** -

    Extra keyword arguments forwarded to `ray.init()`.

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

*Iterator[ClientContext]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.ray.cluster(worker_cu=2, worker_count=2):
        result = client.ray.run(lambda: "hello from Ray", num_cpus=0)
```
