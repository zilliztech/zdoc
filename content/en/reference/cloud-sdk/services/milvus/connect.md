---
title: "connect() | Cloud"
slug: /cloud-sdk/services/milvus/connect
sidebar_label: "connect()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Construct a native pymilvus.MilvusClient for an online cluster, an in07 query cluster, or project Kite. | Cloud"
sidebar_position: 306
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# connect()

Construct a native pymilvus.MilvusClient for an online cluster, an in07 query cluster, or project Kite.

When ``token`` is omitted, a per-RPC gRPC ``ClientInterceptor`` is installed to refresh the active API key on every outbound RPC. This prevents 30-minute sandbox credential expiration.

## Request syntax\{#request-syntax}

```python
connect(
    cluster_id: str | None = None,
    db_name: str = '',
    timeout: float | None = None,
    token: str | None = None,
    on_demand: bool | None = None,
    **kwargs,
) -> MilvusClient
```

**PARAMETERS:**

- **cluster_id** (*str | None*) -

    Identifier of the cluster to connect to.
- **db_name** (*str*) -

    Name of the database used by the connection.
- **token** (*str | None*) -

    Optional Milvus authentication token or `user:password` credential. When omitted, the SDK injects the active API key and refreshes it on every outbound RPC.
- **on_demand** (*bool | None*) -

    Selects an On-Demand Kite query cluster; the SDK infers this for cluster IDs with an `in07-` prefix.
- **kwargs** -

    Extra keyword arguments passed through to the underlying client or operation.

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

*MilvusClient*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    # Requires the [milvus] extra: pip install "zilliz-sdk[milvus]"
    mc = client.milvus.connect(
        "in01-xxxxxxxxxxxxxxxxxxxx",
        db_name="default",
    )
    print(mc.list_collections())
```
