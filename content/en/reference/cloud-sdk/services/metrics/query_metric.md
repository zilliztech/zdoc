---
title: "query_metric() | Cloud"
slug: /cloud-sdk/services/metrics/query_metric
sidebar_label: "query_metric()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Executes one or more metric queries for a cluster via `POST /v2/clusters/{CLUSTER_ID}/metrics/query`. | Cloud"
sidebar_position: 125
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query_metric()

Executes one or more metric queries for a cluster via `POST /v2/clusters/{CLUSTER_ID}/metrics/query`.

## Request syntax\{#request-syntax}

```python
query_metric(
    cluster_id: str,
    granularity: str,
    metric_queries: list[Mapping[str, Any]],
    start: str | None = None,
    end: str | None = None,
    period: str | None = None,
    db_name: str | None = None,
    collection_name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/{CLUSTER_ID}/metrics/query`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

    Required identifier of the cluster whose metrics are queried.
- **granularity** (*str*) -

    **[REQUIRED]**

    Interval at which metrics are reported, provided as an ISO 8601 duration with a minimum of `PT30S`.
- **metric_queries** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

    List of metric queries to run.
- **start** (*str | None*) -

    Beginning of the metrics period, expressed in ISO 8601 UTC format.
- **end** (*str | None*) -

    Optional end of the metrics period, expressed in ISO 8601 UTC format.
- **period** (*str | None*) -

    Length of the metrics period, expressed as an ISO 8601 duration.
- **db_name** (*str | None*) -

    Optional name of the database associated with the metrics query.
- **collection_name** (*str | None*) -

    Optional collection name used to narrow the metrics query.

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
    result = client.metrics.query_metric(
        cluster_id="in01-xxxxxxxxxxxxxxxxxxxx",
        granularity="PT1M",
        metric_queries=[{"name": "REQ_SEARCH_COUNT"}],
    )
```
