---
title: "create_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/create_query_cluster
sidebar_label: "create_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create On-Demand Cluster (POST /v2/clusters/createOnDemandCluster). | Cloud"
sidebar_position: 71
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_query_cluster()

Create On-Demand Cluster (POST /v2/clusters/createOnDemandCluster).

## Request syntax\{#request-syntax}

```python
create_query_cluster(
    project_id: str,
    region_id: str,
    cu_size: int,
    cluster_name: str,
    auto_suspend: str | None = None,
    max_query_node_cu: int | None = None,
    max_query_node_replicas: int | None = None,
    description: str | None = None,
    keep_warm: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/clusters/createOnDemandCluster`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **cu_size** (*int*) -

    **[REQUIRED]**
- **cluster_name** (*str*) -

    **[REQUIRED]**
- **auto_suspend** (*str | None*) -
- **max_query_node_cu** (*int | None*) -
- **max_query_node_replicas** (*int | None*) -
- **description** (*str | None*) -
- **keep_warm** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
