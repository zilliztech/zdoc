---
title: "add_secondary_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/add_secondary_cluster
sidebar_label: "add_secondary_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Add Secondary Clusters (POST /v2/globalClusters/\\{globalClusterId\\}/secondaryClusters). | Cloud"
sidebar_position: 103
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_secondary_cluster()

Add Secondary Clusters (POST /v2/globalClusters/\{globalClusterId\}/secondaryClusters).

## Request syntax\{#request-syntax}

```python
add_secondary_cluster(
    global_cluster_id: str,
    secondary_clusters: list[Mapping[str, Any]],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/secondaryClusters`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
