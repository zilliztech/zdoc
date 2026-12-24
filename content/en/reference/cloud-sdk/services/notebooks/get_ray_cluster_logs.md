---
title: "get_ray_cluster_logs() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_logs
sidebar_label: "get_ray_cluster_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve Loki logs for a Ray cluster, filtering out system heartbeat noise by default (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/logs). | Cloud"
sidebar_position: 203
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_logs()

Retrieve Loki logs for a Ray cluster, filtering out system heartbeat noise by default (GET /v2/ray/clusters/\{rayJobId\}/ray-history/logs).

## Request syntax\{#request-syntax}

```python
get_ray_cluster_logs(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    start: int | None = None,
    end: int | None = None,
    pod: str | None = None,
    node_id: str | None = None,
    worker_id: str | None = None,
    actor_id: str | None = None,
    role: str | None = None,
    include_system: bool | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/logs`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Ray job identifier.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`.
- **start** (*int | None*) -

    Start of the time range, as a UTC epoch timestamp in milliseconds.
- **end** (*int | None*) -

    End timestamp, given in UTC epoch milliseconds.
- **pod** (*str | None*) -

    Restrict the returned Ray logs to a specific pod name.
- **node_id** (*str | None*) -

    Filter Ray logs by node ID.
- **worker_id** (*str | None*) -

    Restrict Ray logs to the specified worker ID.
- **actor_id** (*str | None*) -

    Actor ID used to filter Ray logs.
- **role** (*str | None*) -

    Restrict Ray logs to the given role (`driver`, `worker`, `runtime-env`, or `system`).
- **include_system** (*bool | None*) -

    Whether to include `ray-system` heartbeat logs, which are excluded by default.
- **keyword** (*str | None*) -

    Optional substring used to filter log lines.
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

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.get_ray_cluster_logs(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
