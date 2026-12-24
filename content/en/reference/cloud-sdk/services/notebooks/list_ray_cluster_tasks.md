---
title: "list_ray_cluster_tasks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_tasks
sidebar_label: "list_ray_cluster_tasks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve a paginated list of Ray tasks for a cluster, including parent_task_id hierarchy information and log byte ranges (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/tasks). | Cloud"
sidebar_position: 240
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_tasks()

Retrieve a paginated list of Ray tasks for a cluster, including parent_task_id hierarchy information and log byte ranges (GET /v2/ray/clusters/\{rayJobId\}/ray-history/tasks).

## Request syntax\{#request-syntax}

```python
list_ray_cluster_tasks(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    func_name: str | None = None,
    state: str | None = None,
    parent_task_id: str | None = None,
    actor_id: str | None = None,
    node_id: str | None = None,
    worker_id: str | None = None,
    cell_execution_id: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/tasks`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Ray job that owns the tasks returned by the request.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier used to scope the request.
- **region_id** (*str | None*) -

    Cloud region for the request, for example `aws-us-west-2`.
- **job_id** (*str | None*) -

    Identifier of the job used to filter the listed Ray tasks.
- **func_name** (*str | None*) -

    Filter Ray tasks by the name of the executed function.
- **state** (*str | None*) -

    Return only Ray history records whose lifecycle state matches the specified value.
- **parent_task_id** (*str | None*) -

    Return only Ray tasks whose parent task ID matches the specified value.
- **actor_id** (*str | None*) -

    Actor ID used to filter the Ray logs.
- **node_id** (*str | None*) -

    Return only Ray tasks associated with the given Ray node ID.
- **worker_id** (*str | None*) -

    Return only Ray tasks associated with the specified Ray worker ID.
- **cell_execution_id** (*str | None*) -

    Identifier of the cell execution.
- **after_id** (*int | None*) -

    Cursor supplied by `nextAfterId` from a previous page; it cannot be combined with `page`.
- **limit** (*int | None*) -

    Maximum number of items to return per page.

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

**ITERATION:** `iter_ray_cluster_tasks(...)` walks every page of this operation — see [`iter_ray_cluster_tasks()`](./iter_ray_cluster_tasks.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_ray_cluster_tasks(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    )
```
