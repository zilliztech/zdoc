---
title: "read_milvus() | Cloud"
slug: /cloud-sdk/services/ray/read_milvus
sidebar_label: "read_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read a named snapshot and run ``transform(dataset)`` on the connected Ray cluster. | Cloud"
sidebar_position: 498
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# read_milvus()

Read a named snapshot and run ``transform(dataset)`` on the connected Ray cluster.

The service resolves the snapshot using your current permissions and the
connected cluster's read grant. The cluster reads the resolved file with its
workload identity. Return a small, serializable result such as a count or sample.

Collections containing ``ARRAY<STRUCT>`` (``struct_array_fields``) are not
currently supported.

## Request syntax\{#request-syntax}

```python
read_milvus(
    instance_id: str,
    collection_name: str,
    snapshot_name: str,
    transform: Callable[[Dataset], _R],
    db_name: str = 'default',
    columns: list[str] | None = None,
    filter: str | None = None,
) -> _R
```

**PARAMETERS:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    The `instance_id` argument.
- **collection_name** (*str*) -

    **[REQUIRED]**

    Name of the collection.
- **snapshot_name** (*str*) -

    **[REQUIRED]**

    Snapshot name.
- **transform** (*Callable[[Dataset], _R]*) -

    **[REQUIRED]**

    The `transform` argument.
- **db_name** (*str*) -

    Name of the database.
- **columns** (*list[str] | None*) -

    The `columns` argument.
- **filter** (*str | None*) -

    Scalar boolean filter expression.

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

*_R*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.ray.read_milvus(
        instance_id="",
        collection_name="my_collection",
        snapshot_name="my_snapshot",
        transform=None,
    )
```
