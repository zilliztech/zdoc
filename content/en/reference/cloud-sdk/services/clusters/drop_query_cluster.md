---
title: "drop_query_cluster() | Cloud"
slug: /cloud-sdk/services/clusters/drop_query_cluster
sidebar_label: "drop_query_cluster()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete On-Demand Cluster (DELETE /v2/clusters/onDemandClusters/\\{CLUSTER_ID\\}). | Cloud"
sidebar_position: 76
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# drop_query_cluster()

Delete On-Demand Cluster (DELETE /v2/clusters/onDemandClusters/\{CLUSTER_ID\}).

## Request syntax\{#request-syntax}

```python
drop_query_cluster(
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/clusters/onDemandClusters/{CLUSTER_ID}`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
