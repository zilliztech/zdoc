---
title: "get_ray_cluster_metrics() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_metrics
sidebar_label: "get_ray_cluster_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read per-pod CPU, memory, Ray Object Store, or GPU metrics for a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/metrics). | Cloud"
sidebar_position: 204
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_metrics()

Read per-pod CPU, memory, Ray Object Store, or GPU metrics for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/metrics).

## Request syntax\{#request-syntax}

```python
get_ray_cluster_metrics(
    ray_job_id: str,
    metric: str,
    project_id: str | None = None,
    region_id: str | None = None,
    start: int | None = None,
    end: int | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/metrics`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **metric** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **start** (*int | None*) -
- **end** (*int | None*) -
- **step_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
