---
title: "modify_global_cluster_cu() | Cloud"
slug: /cloud-sdk/services/global_clusters/modify_global_cluster_cu
sidebar_label: "modify_global_cluster_cu()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Modify Global Cluster CU (POST /v2/globalClusters/\\{globalClusterId\\}/modifyCU). | Cloud"
sidebar_position: 113
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# modify_global_cluster_cu()

Modify Global Cluster CU (POST /v2/globalClusters/\{globalClusterId\}/modifyCU).

## Request syntax\{#request-syntax}

```python
modify_global_cluster_cu(
    global_cluster_id: str,
    cu_size: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/modifyCU`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**
- **cu_size** (*int | None*) -
- **autoscaling** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
