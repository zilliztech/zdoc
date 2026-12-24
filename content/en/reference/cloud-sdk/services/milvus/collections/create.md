---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/collections/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a collection either in quick mode with dimension and metric_type, or from a full schema body. | Cloud"
sidebar_position: 318
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a collection either in quick mode with dimension and metric_type, or from a full schema body.

## Request syntax\{#request-syntax}

```python
create(
    collection_name: str | None = None,
    dimension: int | None = None,
    metric_type: str | None = None,
    id_type: str | None = None,
    auto_id: bool | None = None,
    primary_field_name: str | None = None,
    vector_field_name: str | None = None,
    schema: Mapping[str, Any] | None = None,
    index_params: Sequence[Mapping[str, Any]] | None = None,
    params: Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -

    Name of the collection to create.
- **dimension** (*int | None*) -

    Number of dimensions for the collection's vectors.
- **metric_type** (*str | None*) -

    Distance metric used for the collection, for example `COSINE`, `L2`, or `IP`.
- **id_type** (*str | None*) -

    Type of the collection's primary key.
- **auto_id** (*bool | None*) -

    Controls whether the collection automatically generates primary keys.
- **primary_field_name** (*str | None*) -

    Name of the primary key field for the collection.
- **vector_field_name** (*str | None*) -

    Name of the vector field in the collection.
- **schema** (*Mapping[str, Any] | None*) -

    Complete schema describing the collection to create.
- **index_params** (*Sequence[Mapping[str, Any]] | None*) -

    Index definitions for the collection, or for an index creation request.
- **params** (*Mapping[str, Any] | None*) -

    Additional parameters for the collection sent in the Milvus create request.
- **options** -

    Extra keyword arguments that are forwarded to the Milvus REST operation.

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
    result = client.milvus.collections.create(
        collection_name="my_collection",
        dimension=4,
        metric_type="COSINE",
        index_params=[
            {"field_name": "vector", "index_type": "AUTOINDEX", "metric_type": "COSINE"}
        ],
    )
```
