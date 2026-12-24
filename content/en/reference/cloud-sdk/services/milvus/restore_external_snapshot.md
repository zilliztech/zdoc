---
title: "restore_external_snapshot() | Cloud"
slug: /cloud-sdk/services/milvus/restore_external_snapshot
sidebar_label: "restore_external_snapshot()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore an external snapshot, such as one from ray-milvus, into a new collection, optionally waiting for the operation to reach a terminal state. | Cloud"
sidebar_position: 308
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_external_snapshot()

Restore an external snapshot, such as one from ray-milvus, into a new collection, optionally waiting for the operation to reach a terminal state.

## Request syntax\{#request-syntax}

```python
restore_external_snapshot(
    target_collection_name: str,
    snapshot_metadata_uri: str,
    cluster_id: str | None = None,
    endpoint: str | None = None,
    db_name: str = '',
    external_spec: str | Mapping[str, Any] | None = None,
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

- **target_collection_name** (*str*) -

    **[REQUIRED]**

    Name of the target collection that will receive the restored snapshot.
- **snapshot_metadata_uri** (*str*) -

    **[REQUIRED]**

    URI pointing to the external snapshot metadata.
- **cluster_id** (*str | None*) -

    The cluster's identifier.
- **endpoint** (*str | None*) -

    URL of the Milvus endpoint.
- **db_name** (*str*) -

    Database name.
- **external_spec** (*str | Mapping[str, Any] | None*) -

    Specification of the external source.
- **wait** (*bool*) -

    Whether to wait until the restore reaches a terminal state; defaults to true.
- **token** (*str | None*) -

    Milvus authentication token or a `user:password` credential; when not provided, the SDK supplies the current API key.
- **on_demand** (*bool | None*) -

    Select an On-Demand Kite query cluster as the target; inferred for `in07-` cluster IDs.
- **allow_custom_endpoint** (*bool*) -

    Permit an explicit endpoint that lies outside the standard Zilliz Cloud domains.
- **request_timeout** (*float | tuple[float, float] | None*) -

    HTTP timeout for each request, in seconds; when `None`, the client default applies.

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
    result = client.milvus.restore_external_snapshot(
        target_collection_name="restored_collection",
        snapshot_metadata_uri="s3://my-bucket/snapshots/metadata.json",
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        wait=True,
    )
```
