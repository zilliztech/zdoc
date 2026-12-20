---
title: "connect() | Cloud"
slug: /cloud-sdk/services/spark/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Prepare the cluster via ComputeProxy/Prepare and return a connected SparkSession. | Cloud"
sidebar_position: 444
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Prepare the cluster via ComputeProxy/Prepare and return a connected SparkSession.

To select a fixed cluster size, supply executor_cu (1, 2, 4, or 8) and executor_count.
driver_cu defaults to executor_cu. Omit all three to use the service default.
Exiting a ``with client.spark.connect() as spark:`` block only closes the local Spark
session (preserving the warm remote cluster); use ``client.spark.cluster()`` to stop
the remote companion cluster automatically on exit.

## Request syntax\{#request-syntax}

```python
connect(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    timeout: float = 900,
    poll_interval: float = 3,
    rpc_timeout: float = 30,
    max_transient_unavailable: int = 3,
    on_stage: Callable[[PrepareStatus], None] | None = None,
    collect_row_limit: int | None = 100000,
    enable_row_cap: bool = True,
    enable_progress: bool = True,
    enable_cell_tags: bool = True,
    session_tags: Sequence[str] = (),
    max_retries: int | None = None,
    force_rebuild: bool = False,
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
    frame_output: Callable[[Any], dict[str, Any]] | None = None,
) -> SparkSession
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -

    Driver compute units.
- **executor_cu** (*int | None*) -

    Executor compute units.
- **executor_count** (*int | None*) -

    Number of Spark executors.
- **rpc_timeout** (*float*) -

    Timeout in seconds for gRPC calls.
- **max_transient_unavailable** (*int*) -

    Maximum number of transient `UNAVAILABLE` retries while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback invoked with each `PrepareStatus` update.
- **collect_row_limit** (*int | None*) -

    Maximum number of rows a Spark DataFrame action may collect.
- **enable_row_cap** (*bool*) -

    Enforce the client-side collect row limit.
- **enable_progress** (*bool*) -

    Show Spark progress output.
- **enable_cell_tags** (*bool*) -

    Attach cell-correlation tags to Spark requests.
- **session_tags** (*Sequence[str]*) -

    Additional Spark session tags.
- **max_retries** (*int | None*) -

    Maximum number of retries.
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
- **user_id** (*str | None*) -

    Organization member user ID.
- **session_id** (*str | None*) -

    Spark Connect session ID.
- **params** (*Mapping[str, str] | None*) -

    Additional Spark Connect channel parameters.
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    Optional callback converting a Spark DataFrame result to a dict.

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

*SparkSession*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [spark] extra: pip install "zilliz-sdk[spark]"
    spark = client.spark.connect(
        executor_cu=2,
        executor_count=2,
    )
    spark.read.parquet("volume://incoming/docs.parquet").show()
```
