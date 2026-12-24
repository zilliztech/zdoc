---
title: "iter_ray_cluster_tasks() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_ray_cluster_tasks
sidebar_label: "iter_ray_cluster_tasks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Page through every item returned by list_ray_cluster_tasks. | Cloud"
sidebar_position: 224
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_ray_cluster_tasks()

Page through every item returned by list_ray_cluster_tasks.

## Request syntax\{#request-syntax}

```python
iter_ray_cluster_tasks(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Ray job whose tasks are listed.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project to query.
- **region_id** (*str | None*) -

    Cloud region identifier, for example, `aws-us-west-2`.
- **job_id** (*str | None*) -

    Job identifier.
- **func_name** (*str | None*) -

    Restrict results to Ray tasks whose function name matches this value.
- **state** (*str | None*) -

    Lifecycle state used to filter Ray history records.
- **parent_task_id** (*str | None*) -

    Restrict results to Ray tasks with this parent task ID.
- **actor_id** (*str | None*) -

    Actor ID used to filter Ray logs.
- **node_id** (*str | None*) -

    Filter for a specific Ray node ID.
- **worker_id** (*str | None*) -

    Ray worker ID used as a filter.
- **cell_execution_id** (*str | None*) -

    Identifier of the cell execution.
- **after_id** (*int | None*) -

    Opaque cursor returned as `nextAfterId` by the previous page; cannot be used together with `page`.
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

*Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.notebooks.iter_ray_cluster_tasks(
        ray_job_id="rayjob-xxxxxxxx",
        limit=10,
    ):
        print(item)
```
