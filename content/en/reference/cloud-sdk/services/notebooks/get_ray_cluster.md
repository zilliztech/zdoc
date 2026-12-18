---
title: "get_ray_cluster() | Cloud"
slug: /cloud-sdk/services/notebooks/get_ray_cluster
sidebar_label: "get_ray_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Get summary metadata, job views, completeness, and diagnostics for a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}). | Cloud"
sidebar_position: 201
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_ray_cluster()

Get summary metadata, job views, completeness, and diagnostics for a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}).

## Request syntax\{#request-syntax}

```python
get_ray_cluster(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
