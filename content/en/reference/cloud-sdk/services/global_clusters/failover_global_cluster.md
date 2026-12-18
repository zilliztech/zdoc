---
title: "failover_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/failover_global_cluster
sidebar_label: "failover_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Failover Global Cluster (POST /v2/globalClusters/\\{globalClusterId\\}/failover). | Cloud"
sidebar_position: 108
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# failover_global_cluster()

Failover Global Cluster (POST /v2/globalClusters/\{globalClusterId\}/failover).

## Request syntax\{#request-syntax}

```python
failover_global_cluster(
    global_cluster_id: str,
    new_primary_cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/failover`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**
- **new_primary_cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
