---
title: "get_spark_application_metrics_bundle() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_metrics_bundle
sidebar_label: "get_spark_application_metrics_bundle()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve several per-pod Spark resource metrics for a Spark application in one request (GET /v2/spark/applications/\\{applicationId\\}/spark-history/metrics/bundle). | Cloud"
sidebar_position: 211
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_metrics_bundle()

Retrieve several per-pod Spark resource metrics for a Spark application in one request (GET /v2/spark/applications/\{applicationId\}/spark-history/metrics/bundle).

## Request syntax\{#request-syntax}

```python
get_spark_application_metrics_bundle(
    application_id: str,
    start: int,
    end: int,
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

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/metrics/bundle`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Spark application.
- **start** (*int*) -

    **[REQUIRED]**

    Starting timestamp, expressed in UTC epoch milliseconds.
- **end** (*int*) -

    **[REQUIRED]**

    End of the queried time range, expressed as a UTC epoch timestamp in milliseconds.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **metrics** (*list[str] | None*) -

    Names of the metrics to include in the response.
- **step_seconds** (*int | None*) -

    Step interval for the metrics, expressed in seconds.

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
    result = client.notebooks.get_spark_application_metrics_bundle(
        application_id="app-xxxxxxxx",
        start=1700000000000,
        end=1700000600000,
    )
```
