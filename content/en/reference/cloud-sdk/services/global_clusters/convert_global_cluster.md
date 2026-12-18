---
title: "convert_global_cluster() | Cloud"
slug: /cloud-sdk/services/global_clusters/convert_global_cluster
sidebar_label: "convert_global_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Convert Cluster to Global Cluster (POST /v2/globalClusters/convert). | Cloud"
sidebar_position: 104
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# convert_global_cluster()

Convert Cluster to Global Cluster (POST /v2/globalClusters/convert).

## Request syntax\{#request-syntax}

```python
convert_global_cluster(
    cluster_id: str,
    global_cluster_name: str,
    secondary_clusters: list[Mapping[str, Any]],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/convert`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**
- **global_cluster_name** (*str*) -

    **[REQUIRED]**
- **secondary_clusters** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
