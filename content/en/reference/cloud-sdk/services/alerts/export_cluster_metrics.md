---
title: "export_cluster_metrics() | Cloud"
slug: /cloud-sdk/services/alerts/export_cluster_metrics
sidebar_label: "export_cluster_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Export Cluster Metrics (GET /v2/clusters/\\{CLUSTER_ID\\}/metrics/export). | Cloud"
sidebar_position: 42
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# export_cluster_metrics()

Export Cluster Metrics (GET /v2/clusters/\{CLUSTER_ID\}/metrics/export).

## Request syntax\{#request-syntax}

```python
export_cluster_metrics(
    cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters/{CLUSTER_ID}/metrics/export`

**PARAMETERS:**

- **cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
