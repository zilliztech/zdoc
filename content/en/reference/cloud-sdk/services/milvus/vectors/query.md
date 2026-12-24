---
title: "query() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/query
sidebar_label: "query()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve entities from a collection by applying a scalar boolean filter expression. | Cloud"
sidebar_position: 380
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query()

Retrieve entities from a collection by applying a scalar boolean filter expression.

## Request syntax\{#request-syntax}

```python
query(
    collection_name: str,
    filter: str,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**

    Name of the collection targeted by the query.
- **filter** (*str*) -

    **[REQUIRED]**

    Scalar boolean expression used to filter query results.
- **limit** (*int | None*) -

    Maximum number of entities returned by the query.
- **output_fields** (*Sequence[str] | None*) -

    Fields to include in the entities returned by the query.
- **partition_names** (*Sequence[str] | None*) -

    Names of the partitions to query.
- **options** -

    Extra keyword arguments passed through to the Milvus REST operation.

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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.milvus.vectors.query(
        collection_name="my_collection",
        filter="id > 0",
        limit=10,
    )
```
