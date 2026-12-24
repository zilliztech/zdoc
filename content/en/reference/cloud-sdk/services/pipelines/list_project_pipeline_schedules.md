---
title: "list_project_pipeline_schedules() | Cloud"
slug: /cloud-sdk/services/pipelines/list_project_pipeline_schedules
sidebar_label: "list_project_pipeline_schedules()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve Pipeline schedules for a project and region, ordered newest first (GET /v2/pipelines/schedules). | Cloud"
sidebar_position: 295
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_project_pipeline_schedules()

Retrieve Pipeline schedules for a project and region, ordered newest first (GET /v2/pipelines/schedules).

## Request syntax\{#request-syntax}

```python
list_project_pipeline_schedules(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    status: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/schedules`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`.
- **pipeline_id** (*str | None*) -

    The Pipeline's identifier.
- **notebook_id** (*str | None*) -

    The Notebook's identifier.
- **search** (*str | None*) -

    Case-insensitive keyword filter used when searching schedules.
- **status** (*str | None*) -

    Restrict results to schedules with one of these statuses: `ACTIVE`, `PAUSED`, `FROZEN`, `MISSING`, or `UNAVAILABLE`.
- **page** (*int | None*) -

    Page number to retrieve, using 1-based indexing with valid values from 1 to 10000.
- **limit** (*int | None*) -

    Maximum number of schedule items returned in the response.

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
    result = client.pipelines.list_project_pipeline_schedules(limit=10)
```
