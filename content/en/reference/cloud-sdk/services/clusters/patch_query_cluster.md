---
title: "patch_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/patch_query_cluster
sidebar_label: "patch_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update On-Demand Cluster (PATCH /v2/clusters/onDemandClusters/\\{CLUSTER_ID\\}). | Cloud"
sidebar_position: 87
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# patch_query_cluster()

Update On-Demand Cluster (PATCH /v2/clusters/onDemandClusters/\{CLUSTER_ID\}).

## Request syntax\{#request-syntax}

```python
patch_query_cluster(
    cluster_id: str,
    auto_suspend: str | None = None,
    cluster_name: str | None = None,
    description: str | None = None,
    cu_size: int | None = None,
    keep_warm: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/clusters/onDemandClusters/{CLUSTER_ID}`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **auto_suspend** (*str | None*) -
- **cluster_name** (*str | None*) -
- **description** (*str | None*) -
- **cu_size** (*int | None*) -
- **keep_warm** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
