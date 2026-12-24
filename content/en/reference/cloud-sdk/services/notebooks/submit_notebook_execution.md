---
title: "submit_notebook_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/submit_notebook_execution
sidebar_label: "submit_notebook_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Notebook execution so that it enters the QUEUED state immediately (POST /v2/notebooks/\\{notebookId\\}/executions). | Cloud"
sidebar_position: 263
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_notebook_execution()

Submit a Notebook execution so that it enters the QUEUED state immediately (POST /v2/notebooks/\{notebookId\}/executions).

## Request syntax\{#request-syntax}

```python
submit_notebook_execution(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    cell_ids: list[str] | None = None,
    params: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/executions`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook to submit for execution.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project for the execution submission.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **request_id** (*str | None*) -

    Request ID that makes the Notebook mutation idempotent.
- **expected_edit_seq** (*int | None*) -

    Expected Notebook edit sequence used for optimistic concurrency control.
- **cell_ids** (*list[str] | None*) -

    Ordered list of Notebook cell IDs to execute; if omitted, all code cells run.
- **params** (*Mapping[str, Any] | None*) -

    Runtime parameters supplied to the execution, with string keys and string values.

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
    result = client.notebooks.submit_notebook_execution(
        notebook_id="nb-xxxxxxxx",
        cell_ids=["00000000-0000-0000-0000-000000000001"],
        params={"env": "prod"},
    )
```
