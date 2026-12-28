---
title: "write_milvus() | Cloud"
slug: /cloud-sdk/services/ray/write_milvus
sidebar_label: "write_milvus()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Write a Ray Data dataset to a managed Dedicated or Kite collection. | Cloud"
sidebar_position: 501
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# write_milvus()

Write a Ray Data dataset to a managed Dedicated or Kite collection.

The cluster calls the zero-argument dataset factory. Omit schema to append
to an existing collection, or supply serialized Milvus CollectionSchema
bytes to restore a new collection. Writes run through a service snapshot
and Milvus bulk import, which is intended for batch loads rather than
high-frequency small-batch streaming writes.

Dataset column names and Arrow types must match the target collection
schema. Dense floating-point vector columns must use Arrow `float32`
elements (for example `pyarrow.FixedSizeListArray` or
`pyarrow.list_(pyarrow.float32(), dim)`); Python `float` lists created
via `ray.data.from_items` default to `double` and are rejected without
implicit narrowing.

The timeout covers the operation in seconds. A timed-out submission may
still complete. Check the Milvus job before retrying. The result reports
the job, row count and cleanup status.

## Request syntax\{#request-syntax}

```python
write_milvus(
    instance_id: str,
    collection_name: str,
    dataset: Callable[[], Dataset],
    db_name: str = 'default',
    schema: bytes | None = None,
    timeout: float = 1800,
) -> dict[str, Any]
```

**PARAMETERS:**

- **instance_id** (*str*) -

    **[REQUIRED]**

    ID of the target Dedicated or Kite instance that hosts the destination collection.
- **collection_name** (*str*) -

    **[REQUIRED]**

    Name of the collection.
- **dataset** (*Callable[[], Dataset]*) -

    **[REQUIRED]**

    The `dataset` argument.
- **db_name** (*str*) -

    Name of the database.
- **schema** (*bytes | None*) -

    Full collection schema for collection creation.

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
    result = client.ray.write_milvus(
        instance_id="",
        collection_name="my_collection",
        dataset=None,
    )
```
