---
title: "search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/search
sidebar_label: "search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Perform approximate nearest neighbor vector search. | Cloud"
sidebar_position: 381
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# search()

Perform approximate nearest neighbor vector search.

## Request syntax\{#request-syntax}

```python
search(
    collection_name: str,
    data: Sequence[Any],
    anns_field: str | None = None,
    limit: int | None = None,
    filter: str | None = None,
    output_fields: Sequence[str] | None = None,
    search_params: Mapping[str, Any] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**

    Name of the collection.
- **data** (*Sequence[Any]*) -

    **[REQUIRED]**

    Query vector or batch of query vectors.
- **anns_field** (*str | None*) -

    Vector field to search (defaults to the collection's vector field).
- **limit** (*int | None*) -

    Maximum number of items to return.
- **filter** (*str | None*) -

    Scalar boolean filter expression.
- **output_fields** (*Sequence[str] | None*) -

    Fields to include in returned entities.
- **search_params** (*Mapping[str, Any] | None*) -

    Vector search parameters.
- **partition_names** (*Sequence[str] | None*) -

    Partition names.
- **options** -

    Additional keyword arguments forwarded to the Milvus REST operation.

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
    result = client.milvus.vectors.search(
        collection_name="my_collection",
        data=[[0.1, 0.2, 0.3, 0.4]],
        limit=5,
        output_fields=["text"],
    )
```
