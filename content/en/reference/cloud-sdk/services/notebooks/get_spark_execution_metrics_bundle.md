---
title: "get_spark_execution_metrics_bundle() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_execution_metrics_bundle
sidebar_label: "get_spark_execution_metrics_bundle()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve multiple per-pod Spark resource metrics in a single request (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history/metrics/bundle). | Cloud"
sidebar_position: 215
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_execution_metrics_bundle()

Retrieve multiple per-pod Spark resource metrics in a single request (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/metrics/bundle).

## Request syntax\{#request-syntax}

```python
get_spark_execution_metrics_bundle(
    notebook_id: str,
    execution_id: str,
    start: int,
    end: int,
    spark_application_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    metrics: list[str] | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/metrics/bundle`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Notebook identifier.
- **execution_id** (*str*) -

    **[REQUIRED]**

    ID of the Notebook or Pipeline execution.
- **start** (*int*) -

    **[REQUIRED]**

    Timestamp marking the start of the query interval, in UTC epoch milliseconds.
- **end** (*int*) -

    **[REQUIRED]**

    Timestamp marking the end of the query interval, in UTC epoch milliseconds.
- **spark_application_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Spark application.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier (for example, `aws-us-west-2`).
- **metrics** (*list[str] | None*) -

    Names of the metrics to retrieve.
- **step_seconds** (*int | None*) -

    Step interval, in seconds, for the returned metrics.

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
    result = client.notebooks.get_spark_execution_metrics_bundle(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
        start=1700000000000,
        end=1700000600000,
        spark_application_id="app-xxxxxxxx",
    )
```
