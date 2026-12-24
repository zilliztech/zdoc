---
title: "list_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/list_pipeline_runs
sidebar_label: "list_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve runs for a Pipeline, ordered newest first (GET /v2/pipelines/\\{pipelineId\\}/runs). | Cloud"
sidebar_position: 291
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_pipeline_runs()

Retrieve runs for a Pipeline, ordered newest first (GET /v2/pipelines/\{pipelineId\}/runs).

## Request syntax\{#request-syntax}

```python
list_pipeline_runs(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Pipeline whose runs are listed.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier used to scope the request.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`, that scopes the request.
- **after_id** (*str | None*) -

    Cursor identifying the previous page (`nextAfterId`); cannot be combined with `page`.
- **limit** (*int | None*) -

    Maximum number of records returned per page.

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

**ITERATION:** `iter_pipeline_runs(...)` walks every page of this operation — see [`iter_pipeline_runs()`](./iter_pipeline_runs.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.pipelines.list_pipeline_runs(
        pipeline_id="pl-xxxxxxxx",
        limit=10,
    )
```
