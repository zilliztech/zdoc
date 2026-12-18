---
title: "get_ray_cluster_jobs() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster_jobs
sidebar_label: "get_ray_cluster_jobs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read driver jobs, submission jobs, and per-function task progress for a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/jobs). | Cloud"
sidebar_position: 202
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster_jobs()

Read driver jobs, submission jobs, and per-function task progress for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/jobs).

## Request syntax\{#request-syntax}

```python
get_ray_cluster_jobs(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/jobs`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **job_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
