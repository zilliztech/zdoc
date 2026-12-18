---
title: "list_ray_cluster_nodes() | Cloud"
slug: /cloud-sdk/services/notebooks/list_ray_cluster_nodes
sidebar_label: "list_ray_cluster_nodes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Ray nodes belonging to a Ray cluster (GET /v2/ray/clusters/\\{rayJobId\\}/ray-history/nodes). | Cloud"
sidebar_position: 238
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_ray_cluster_nodes()

List Ray nodes belonging to a Ray cluster (GET /v2/ray/clusters/\{rayJobId\}/ray-history/nodes).

## Request syntax\{#request-syntax}

```python
list_ray_cluster_nodes(
    ray_job_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/ray/clusters/{rayJobId}/ray-history/nodes`

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
