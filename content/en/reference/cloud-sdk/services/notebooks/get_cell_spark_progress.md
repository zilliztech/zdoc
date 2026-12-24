---
title: "get_cell_spark_progress() | Cloud"
slug: /cloud-sdk/services/notebooks/get_cell_spark_progress
sidebar_label: "get_cell_spark_progress()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Fetch lightweight live Spark progress and the cluster prepare phase for a single Notebook cell execution through `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellExecutionId}/spark-progress`. | Cloud"
sidebar_position: 191
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_cell_spark_progress()

Fetch lightweight live Spark progress and the cluster prepare phase for a single Notebook cell execution through `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellExecutionId}/spark-progress`.

## Request syntax\{#request-syntax}

```python
get_cell_spark_progress(
    notebook_id: str,
    execution_id: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellExecutionId}/spark-progress`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook that contains the target cell execution.
- **execution_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook or Pipeline execution.
- **cell_execution_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cell execution whose progress is queried.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier associated with the request.
- **region_id** (*str | None*) -

    Cloud region identifier for the request, such as `aws-us-west-2`.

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
    result = client.notebooks.get_cell_spark_progress(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        cell_execution_id="ce-xxxxxxxx",
    )
```
