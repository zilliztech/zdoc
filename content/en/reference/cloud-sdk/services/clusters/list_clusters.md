---
title: "list_clusters() | Cloud"
slug: /cloud-sdk/services/clusters/list_clusters
sidebar_label: "list_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists clusters via `GET /v2/clusters`, using page-number pagination with `current_page` and `page_size`. | Cloud"
sidebar_position: 80
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_clusters()

Lists clusters via `GET /v2/clusters`, using page-number pagination with `current_page` and `page_size`.

## Request syntax\{#request-syntax}

```python
list_clusters(
    page_size: int | None = None,
    current_page: int | None = None,
    region_id: str | None = None,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters`

**PARAMETERS:**

- **page_size** (*int | None*) -

    Specifies how many items each page of results should contain.
- **current_page** (*int | None*) -

    Specifies which 1-based page of results to fetch.
- **region_id** (*str | None*) -

    The cloud region identifier, such as `aws-us-west-2`; optional for this request.
- **project_id** (*str | None*) -

    The Zilliz Cloud project identifier, which is optional for this request.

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

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`clusters`, count=`count`

**ITERATION:** `iter_clusters(...)` walks every page of this operation — see [`iter_clusters()`](./iter_clusters.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.clusters.list_clusters(page_size=10)
```
