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
description: "Execute approximate nearest neighbor vector search against a collection. | Cloud"
sidebar_position: 381
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# search()

Execute approximate nearest neighbor vector search against a collection.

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

    Collection to run the search against.
- **data** (*Sequence[Any]*) -

    **[REQUIRED]**

    A query vector or a batch of query vectors to search with.
- **anns_field** (*str | None*) -

    Name of the vector field to search; if omitted, the collection's vector field is used.
- **limit** (*int | None*) -

    Upper bound on the number of results returned.
- **filter** (*str | None*) -

    Boolean scalar expression used to filter the search results.
- **output_fields** (*Sequence[str] | None*) -

    Entity fields to return with each search result.
- **search_params** (*Mapping[str, Any] | None*) -

    Parameters for the vector search operation.
- **partition_names** (*Sequence[str] | None*) -

    Names of the partitions to search within.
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
    result = client.milvus.vectors.search(
        collection_name="my_collection",
        data=[[0.1, 0.2, 0.3, 0.4]],
        limit=5,
        output_fields=["text"],
    )
```
