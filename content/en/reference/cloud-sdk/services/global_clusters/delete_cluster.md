---
title: "delete_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/delete_cluster
sidebar_label: "delete_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete Global Member Cluster (DELETE /v2/globalClusters/\\{globalClusterId\\}/clusters/\\{clusterId\\}). | Cloud"
sidebar_position: 106
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_cluster()

Delete Global Member Cluster (DELETE /v2/globalClusters/\{globalClusterId\}/clusters/\{clusterId\}).

## Request syntax\{#request-syntax}

```python
delete_cluster(
    global_cluster_id: str,
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/globalClusters/{globalClusterId}/clusters/{clusterId}`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**
- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
