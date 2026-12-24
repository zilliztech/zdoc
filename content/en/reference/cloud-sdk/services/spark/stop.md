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
description: "Immediately stop the remote companion Spark cluster and close the local SparkSession. | Cloud"
sidebar_position: 446
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stop()

Immediately stop the remote companion Spark cluster and close the local SparkSession.

The call is idempotent: if no active Spark companion cluster is running, it returns ``StopStatus(state="STOP_STATE_NOT_FOUND", stopped=False, ...)``. Afterward, calling ``connect()`` starts a fresh cluster, allowing a new CU size to be chosen if desired.

## Request syntax\{#request-syntax}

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

**PARAMETERS:**

- **interrupt** (*bool*) -

    Whether to interrupt running Spark statements when stopping or closing the session.
- **rpc_timeout** (*float*) -

    Timeout for gRPC calls, expressed in seconds.
- **target** (*str | None*) -

    Explicit gRPC target endpoint to use for the call.
- **insecure** (*bool | None*) -

    Whether to use an insecure, plaintext gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Optional additional gRPC channel options, each supplied as a `(name, value)` pair.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used to verify TLS connections.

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

*StopStatus*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.stop()
```
