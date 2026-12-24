---
title: "get_spark_application_logs() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_logs
sidebar_label: "get_spark_application_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve Spark Driver and Executor logs for an authorized Spark application via `GET /v2/spark/applications/{applicationId}/spark-history/logs`. | Cloud"
sidebar_position: 209
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_logs()

Retrieve Spark Driver and Executor logs for an authorized Spark application via `GET /v2/spark/applications/{applicationId}/spark-history/logs`.

## Request syntax\{#request-syntax}

```python
get_spark_application_logs(
    application_id: str,
    start: int,
    end: int,
    project_id: str | None = None,
    region_id: str | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/logs`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Spark application whose logs are requested.
- **start** (*int*) -

    **[REQUIRED]**

    Start of the requested time range, in UTC epoch milliseconds.
- **end** (*int*) -

    **[REQUIRED]**

    End of the requested time range, in UTC epoch milliseconds.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project associated with the request.
- **region_id** (*str | None*) -

    Identifier of the cloud region, for example `aws-us-west-2`.
- **keyword** (*str | None*) -

    Optional substring used to filter the returned log lines.
- **limit** (*int | None*) -

    Maximum number of items returned in the response.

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
    result = client.notebooks.get_spark_application_logs(
        application_id="app-xxxxxxxx",
        start=1700000000000,
        end=1700000600000,
        limit=10,
    )
```
