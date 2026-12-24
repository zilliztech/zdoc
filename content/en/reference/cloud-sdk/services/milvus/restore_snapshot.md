---
title: "restore_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_snapshot
sidebar_label: "restore_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore a snapshot of a collection, with optional waiting for the restore job to finish. | Cloud"
sidebar_position: 309
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_snapshot()

Restore a snapshot of a collection, with optional waiting for the restore job to finish.

## Request syntax\{#request-syntax}

```python
restore_snapshot(
    source_collection_name: str,
    target_collection_name: str,
    snapshot_name: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    source_db_name: str | None = None,
    target_db_name: str | None = None,
    wait: bool = True,
    poll_interval: float = 2,
    timeout: float | None = 600,
    token: str | None = None,
    on_demand: bool | None = None,
    allow_custom_endpoint: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, str] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **source_collection_name** (*str*) -

    **[REQUIRED]**

    Name of the source collection for the snapshot restore.
- **target_collection_name** (*str*) -

    **[REQUIRED]**

    Name of the destination collection for the restore.
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    Name of the snapshot to restore.
- **cluster_id** (*str | None*) -

    Cluster identifier used for the restore.
- **endpoint** (*str | None*) -

    URL of the Milvus endpoint.
- **db_name** (*str*) -

    Database name for the request.
- **source_db_name** (*str | None*) -

    Name of the source database for the restore.
- **target_db_name** (*str | None*) -

    Name of the destination database for the restore.
- **wait** (*bool*) -

    Whether to wait until the operation reaches a terminal state before returning.
- **token** (*str | None*) -

    Token or `user:password` credential for Milvus authentication; when not supplied, the SDK inserts the current API key automatically.
- **on_demand** (*bool | None*) -

    Whether to target an On-Demand Kite query cluster; the value is inferred for `in07-` cluster IDs.
- **allow_custom_endpoint** (*bool*) -

    Whether to permit an explicitly supplied endpoint outside the standard Zilliz Cloud domains.
- **request_timeout** (*float | tuple[float, float] | None*) -

    HTTP timeout applied to this individual request, in seconds; when `None`, the client default is used.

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.restore_snapshot(
        source_collection_name="my_collection",
        target_collection_name="restored_collection",
        snapshot_name="my_snapshot",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        wait=True,
    )
```
