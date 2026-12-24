---
title: "list_ray_cluster_workers() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_workers
sidebar_label: "list_ray_cluster_workers()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return a paginated collection of Ray worker processes that belong to a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/workers). | Cloud"
sidebar_position: 241
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_workers()

Return a paginated collection of Ray worker processes that belong to a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/workers).

## Request syntax\{#request-syntax}

```python
list_ray_cluster_workers(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    node_id: str | None = None,
    job_id: str | None = None,
    state: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/workers`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Ray job whose worker processes are listed.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project to list Ray worker processes from.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`, to query.
- **node_id** (*str | None*) -

    Ray node ID used to filter the returned worker processes.
- **job_id** (*str | None*) -

    Identifier of the job to match when listing Ray worker processes.
- **state** (*str | None*) -

    Lifecycle state used to filter the returned Ray history records.
- **after_id** (*int | None*) -

    Opaque pagination cursor returned for the previous page (`nextAfterId`); it cannot be combined with `page`.
- **limit** (*int | None*) -

    Maximum number of Ray worker records to return per page.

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_ray_cluster_workers(...)` walks every page of this operation — see [`iter_ray_cluster_workers()`](./iter_ray_cluster_workers.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_workers(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
