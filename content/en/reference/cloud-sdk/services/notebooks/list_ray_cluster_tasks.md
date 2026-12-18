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
description: "List paginated Ray tasks with parent_task_id hierarchy and log byte ranges (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/tasks). | Cloud"
sidebar_position: 240
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_tasks()

List paginated Ray tasks with parent_task_id hierarchy and log byte ranges (GET /v2/ray/clusters/\{rayJobId\}/ray-history/tasks).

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
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **job_id** (*str | None*) -
- **func_name** (*str | None*) -
- **state** (*str | None*) -
- **parent_task_id** (*str | None*) -
- **actor_id** (*str | None*) -
- **node_id** (*str | None*) -
- **worker_id** (*str | None*) -
- **cell_execution_id** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_ray_cluster_tasks(...)` walks every page of this operation — see [`iter_ray_cluster_tasks()`](./iter_ray_cluster_tasks.md).

**RETURN TYPE:**

*Any*
