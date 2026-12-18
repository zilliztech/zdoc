---
title: "list_available_regions() | Cloud"
slug: /cloud-sdk/services/global_clusters/list_available_regions
sidebar_label: "list_available_regions()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Available Global Cluster Regions (GET /v2/globalClusters/availableRegions). | Cloud"
sidebar_position: 111
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_available_regions()

List Available Global Cluster Regions (GET /v2/globalClusters/availableRegions).

## Request syntax\{#request-syntax}

```python
list_available_regions(
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters/availableRegions`

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
