---
title: "iter_project_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/iter_project_pipeline_runs
sidebar_label: "iter_project_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Page through all results from `list_project_pipeline_runs` using an iterator. | Cloud"
sidebar_position: 290
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_project_pipeline_runs()

Page through all results from `list_project_pipeline_runs` using an iterator.

## Request syntax\{#request-syntax}

```python
iter_project_pipeline_runs(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    trigger_type: str | None = None,
    states: list[str] | None = None,
    search: str | None = None,
    include_interactive: bool | None = None,
    execution_mode: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier; for example, `aws-us-west-2`.
- **pipeline_id** (*str | None*) -

    Identifier of the target Pipeline.
- **notebook_id** (*str | None*) -

    Notebook identifier.
- **trigger_type** (*str | None*) -

    Restrict results to Pipeline runs with the given trigger type.
- **states** (*list[str] | None*) -

    Restrict results to Pipeline runs in the specified execution states.
- **search** (*str | None*) -

    Keyword filter that matches without regard to case.
- **include_interactive** (*bool | None*) -

    Whether to include interactive Notebook executions together with Pipeline runs.
- **execution_mode** (*str | None*) -

    Filter results by execution mode, where `BATCH` selects Pipeline runs and `INTERACTIVE` selects Notebook executions.
- **after_id** (*str | None*) -

    Cursor token from the preceding page (`nextAfterId`), which cannot be used together with `page`.
- **page** (*int | None*) -

    Page index to fetch, using 1-based numbering within the range 1 to 10000.
- **limit** (*int | None*) -

    Upper bound on the number of items returned.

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

*Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.pipelines.iter_project_pipeline_runs(limit=10):
        print(item)
```
