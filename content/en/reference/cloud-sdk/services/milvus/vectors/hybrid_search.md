---
title: "hybrid_search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/hybrid_search
sidebar_label: "hybrid_search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Run a hybrid search across multiple vector fields, then rerank the results. | Cloud"
sidebar_position: 378
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# hybrid_search()

Run a hybrid search across multiple vector fields, then rerank the results.

## Request syntax\{#request-syntax}

```python
hybrid_search(
    collection_name: str | None = None,
    search: Sequence[Mapping[str, Any]] | None = None,
    rerank: Mapping[str, Any] | None = None,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -

    Name of the collection on which to run the hybrid search.
- **search** (*Sequence[Mapping[str, Any]] | None*) -

    A collection of hybrid search requests, with one mapping for each vector field.
- **rerank** (*Mapping[str, Any] | None*) -

    Configuration governing how results are reranked in the hybrid search.
- **limit** (*int | None*) -

    Caps the number of results returned by the hybrid search.
- **output_fields** (*Sequence[str] | None*) -

    Fields included in each entity returned by the search.
- **partition_names** (*Sequence[str] | None*) -

    Names of the partitions to include in the hybrid search.
- **options** -

    Extra keyword arguments passed through to the underlying Milvus REST operation.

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
    result = client.milvus.vectors.hybrid_search(
        collection_name="my_collection",
        search=[{"data": [[0.1, 0.2, 0.3, 0.4]], "anns_field": "vector", "params": {"metric_type": "COSINE"}}],
        rerank={"strategy": "rrf", "params": {"k": 60}},
        limit=5,
        output_fields=["text"],
    )
```
