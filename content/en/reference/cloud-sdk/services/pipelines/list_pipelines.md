---
title: "list_pipelines() | Cloud"
slug: /cloud-sdk/services/pipelines/list_pipelines
sidebar_label: "list_pipelines()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve published Pipelines for a project and region, ordered newest first (GET /v2/pipelines). | Cloud"
sidebar_position: 293
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_pipelines()

Retrieve published Pipelines for a project and region, ordered newest first (GET /v2/pipelines).

## Request syntax\{#request-syntax}

```python
list_pipelines(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier for the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **notebook_id** (*str | None*) -

    Identifier of the Notebook referenced by this listing request.
- **search** (*str | None*) -

    Case-insensitive filter that matches on keywords.
- **after_id** (*str | None*) -

    Cursor returned as `nextAfterId` for fetching the next page; mutually exclusive with `page`.
- **page** (*int | None*) -

    1-based page number, ranging from 1 to 10000.
- **limit** (*int | None*) -

    Upper bound on how many items the response returns.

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_pipelines(...)` walks every page of this operation — see [`iter_pipelines()`](./iter_pipelines.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.pipelines.list_pipelines(limit=10)
```
