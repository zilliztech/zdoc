---
title: "get_replication_lag() | Cloud"
slug: /cloud-sdk/services/global_clusters/get_replication_lag
sidebar_label: "get_replication_lag()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Get Global Cluster Replication Lag (GET /v2/globalClusters/\\{globalClusterId\\}/replicationLag). | Cloud"
sidebar_position: 109
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_replication_lag()

Get Global Cluster Replication Lag (GET /v2/globalClusters/\{globalClusterId\}/replicationLag).

## Request syntax\{#request-syntax}

```python
get_replication_lag(
    global_cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters/{globalClusterId}/replicationLag`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
