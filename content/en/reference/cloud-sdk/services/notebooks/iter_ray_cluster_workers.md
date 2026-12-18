---
title: "iter_ray_cluster_workers() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_ray_cluster_workers
sidebar_label: "iter_ray_cluster_workers()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_ray_cluster_workers across pages. | Cloud"
sidebar_position: 225
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_ray_cluster_workers()

Iterate all items from list_ray_cluster_workers across pages.

## Request syntax\{#request-syntax}

```python
iter_ray_cluster_workers(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **ray_job_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **node_id** (*str | None*) -
- **job_id** (*str | None*) -
- **state** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
