---
title: "create_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/create_global_cluster
sidebar_label: "create_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Global Cluster (POST /v2/globalClusters/create). | Cloud"
sidebar_position: 105
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_global_cluster()

Create Global Cluster (POST /v2/globalClusters/create).

## Request syntax\{#request-syntax}

```python
create_global_cluster(
    global_cluster_name: str,
    project_id: str,
    cu_type: str,
    primary_cluster: Mapping[str, Any],
    secondary_clusters: list[Mapping[str, Any]],
    cu_size: int | None = None,
    autoscaling: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/create`

**PARAMETERS:**

- **global_cluster_name** (*str*) -

    **[REQUIRED]**
- **project_id** (*str*) -

    **[REQUIRED]**
- **cu_type** (*str*) -

    **[REQUIRED]**
- **primary_cluster** (*Mapping[str, Any]*) -

    **[REQUIRED]**
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**
- **cu_size** (*int | None*) -
- **autoscaling** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
