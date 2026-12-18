---
title: "remove_global_endpoint() | Cloud"
slug: /cloud-sdk/services/global_clusters/remove_global_endpoint
sidebar_label: "remove_global_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Remove Global Endpoint (POST /v2/globalClusters/\\{globalClusterId\\}/removeGlobalEndpoint). | Cloud"
sidebar_position: 114
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# remove_global_endpoint()

Remove Global Endpoint (POST /v2/globalClusters/\{globalClusterId\}/removeGlobalEndpoint).

## Request syntax\{#request-syntax}

```python
remove_global_endpoint(
    global_cluster_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/globalClusters/{globalClusterId}/removeGlobalEndpoint`

**PARAMETERS:**

- **global_cluster_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
