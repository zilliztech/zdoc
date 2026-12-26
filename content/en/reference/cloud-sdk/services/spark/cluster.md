---
title: "cluster() | Cloud"
slug: /cloud-sdk/services/spark/cluster
sidebar_label: "cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Context manager that provides a connected SparkSession and invokes stop() when leaving the block. | Cloud"
sidebar_position: 443
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cluster()

Context manager that provides a connected SparkSession and invokes stop() when leaving the block.

Use this context manager when a complete Spark phase should terminate the remote companion cluster as soon as the ``with`` block exits, stopping billing; for interactive exploration that keeps the warm remote cluster alive across cells, use ``connect()`` instead.

## Request syntax\{#request-syntax}

```python
cluster(
    driver_cu: int | None = None,
    executor_cu: int | None = None,
    executor_count: int | None = None,
    use_gpu: bool = False,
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
    interrupt: bool = True,
) -> Iterator[SparkSession]
```

**PARAMETERS:**

- **driver_cu** (*int | None*) -

    Compute units assigned to the Spark driver.
- **executor_cu** (*int | None*) -

    The compute units allocated to each Spark executor.
- **executor_count** (*int | None*) -

    The count of Spark executors used for the cluster.
- **use_gpu** (*bool*) -

    The `use_gpu` argument.
- **rpc_timeout** (*float*) -

    Timeout, in seconds, applied to each gRPC call.
- **max_transient_unavailable** (*int*) -

    Maximum number of retries for transient `UNAVAILABLE` errors while waiting for the cluster.
- **on_stage** (*Callable[[PrepareStatus], None] | None*) -

    Optional callback that receives each `PrepareStatus` update.
- **collect_row_limit** (*int | None*) -

    Caps the number of rows a Spark DataFrame action can collect.
- **enable_row_cap** (*bool*) -

    Whether the client-side cap on collected rows is enforced.
- **enable_progress** (*bool*) -

    Controls whether Spark progress output is displayed.
- **enable_cell_tags** (*bool*) -

    Controls whether Spark requests carry cell-correlation tags.
- **session_tags** (*Sequence[str]*) -

    Extra tags to attach to the Spark session.
- **max_retries** (*int | None*) -

    Maximum number of retry attempts.
- **force_rebuild** (*bool*) -

    Forces the compute cluster to be rebuilt.
- **target** (*str | None*) -

    Explicit gRPC target endpoint for the connection.
- **insecure** (*bool | None*) -

    Whether to connect over an insecure, plaintext gRPC channel.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Additional gRPC channel options provided as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used to verify TLS.
- **user_id** (*str | None*) -

    User ID of the organization member.
- **session_id** (*str | None*) -

    Identifier of the Spark Connect session to use.
- **params** (*Mapping[str, str] | None*) -

    Additional parameters for the Spark Connect channel.
- **frame_output** (*Callable[[Any], dict[str, Any]] | None*) -

    Optional callable that converts a Spark DataFrame result into a dictionary.
- **interrupt** (*bool*) -

    Whether to interrupt running Spark statements when the session is stopped or closed.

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

*Iterator[SparkSession]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    with client.spark.cluster(executor_cu=2, executor_count=2) as spark:
        spark.read.parquet("volume://incoming/docs.parquet").show()
```
