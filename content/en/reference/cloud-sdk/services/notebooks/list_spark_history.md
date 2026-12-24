---
title: "list_spark_history() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_history
sidebar_label: "list_spark_history()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve Spark cell history, authorized by the original Notebook's current result-view permission (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history). | Cloud"
sidebar_position: 245
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_history()

Retrieve Spark cell history, authorized by the original Notebook's current result-view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history).

## Request syntax\{#request-syntax}

```python
list_spark_history(
    notebook_id: str,
    execution_id: str,
    kind: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    stage_id: int | None = None,
    stage_attempt: int | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier for the Notebook whose Spark history is read.
- **execution_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook or Pipeline execution.
- **kind** (*str*) -

    **[REQUIRED]**

    Kind of history record to retrieve (for example, `JOB`, `STAGE`, or `TASK`).
- **cell_execution_id** (*str*) -

    **[REQUIRED]**

    Identifier of the cell execution.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.
- **stage_id** (*int | None*) -

    Identifier of the Spark stage.
- **stage_attempt** (*int | None*) -

    Attempt number of the Spark stage.
- **after_id** (*int | None*) -

    Cursor returned as `nextAfterId` by a previous page; do not combine it with `page`.
- **limit** (*int | None*) -

    Caps the number of items returned.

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, cursor=`nextAfterId`

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_spark_history(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        kind="JOB",
        cell_execution_id="ce-xxxxxxxx",
        limit=10,
    )
```
