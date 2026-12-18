---
title: "list_ray_cluster_actors() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_actors
sidebar_label: "list_ray_cluster_actors()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List paginated Ray actors created within a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/actors). | Cloud"
sidebar_position: 237
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_actors()

List paginated Ray actors created within a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/actors).

## Request syntax\{#request-syntax}

```python
list_ray_cluster_actors(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    state: str | None = None,
    cell_execution_id: str | None = None,
    search: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/actors`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **job_id** (*str | None*) -
- **state** (*str | None*) -
- **cell_execution_id** (*str | None*) -
- **search** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_ray_cluster_actors(...)` walks every page of this operation — see [`iter_ray_cluster_actors()`](./iter_ray_cluster_actors.md).

**RETURN TYPE:**

*Any*
