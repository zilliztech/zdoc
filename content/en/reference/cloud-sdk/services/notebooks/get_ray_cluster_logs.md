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
description: "Read Loki logs for a Ray cluster with system heartbeat noise filtered by default (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/logs). | Cloud"
sidebar_position: 203
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_logs()

Read Loki logs for a Ray cluster with system heartbeat noise filtered by default (GET /v2/ray/clusters/\{rayJobId\}/ray-history/logs).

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
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **start** (*int | None*) -
- **end** (*int | None*) -
- **pod** (*str | None*) -
- **node_id** (*str | None*) -
- **worker_id** (*str | None*) -
- **actor_id** (*str | None*) -
- **role** (*str | None*) -
- **include_system** (*bool | None*) -
- **keyword** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
