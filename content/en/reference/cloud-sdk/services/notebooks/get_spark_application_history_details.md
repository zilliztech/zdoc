---
title: "get_spark_application_history_details() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_history_details
sidebar_label: "get_spark_application_history_details()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve detailed Spark Job, Stage, SQL, DAG, Executor, or Environment records for a Spark application (GET /v2/spark/applications/\\{applicationId\\}/spark-history/details). | Cloud"
sidebar_position: 207
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_history_details()

Retrieve detailed Spark Job, Stage, SQL, DAG, Executor, or Environment records for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/details).

## Request syntax\{#request-syntax}

```python
get_spark_application_history_details(
    application_id: str,
    kind: str,
    project_id: str | None = None,
    region_id: str | None = None,
    object_key: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/details`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**

    Spark application identifier used to select the history records to read.
- **kind** (*str*) -

    **[REQUIRED]**

    Kind of history record to retrieve, for example `JOB`, `STAGE`, or `TASK`.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier used for this request.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.
- **object_key** (*str | None*) -

    Object key for the Spark history detail record to retrieve.
- **after_id** (*int | None*) -

    Pagination cursor (`nextAfterId`) supplied by the previous page; do not combine it with `page`.
- **limit** (*int | None*) -

    Maximum number of history detail items to include in each page of results.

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`details`, cursor=`nextAfterId`

**ITERATION:** `iter_spark_application_history_details(...)` walks every page of this operation — see [`iter_spark_application_history_details()`](./iter_spark_application_history_details.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.get_spark_application_history_details(
        application_id="app-xxxxxxxx",
        kind="JOB",
        limit=10,
    )
```
