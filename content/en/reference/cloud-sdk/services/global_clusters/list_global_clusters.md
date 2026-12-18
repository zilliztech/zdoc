---
title: "list_global_clusters() | Cloud"
slug: /cloud-sdk/services/global_clusters/list_global_clusters
sidebar_label: "list_global_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Global Clusters (GET /v2/globalClusters). | Cloud"
sidebar_position: 112
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_global_clusters()

List Global Clusters (GET /v2/globalClusters).

## Request syntax\{#request-syntax}

```python
list_global_clusters(
    page_size: int | None = None,
    current_page: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/globalClusters`

**PARAMETERS:**

- **page_size** (*int | None*) -
- **current_page** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`globalClusters`, count=`count`

**ITERATION:** `iter_global_clusters(...)` walks every page of this operation — see [`iter_global_clusters()`](./iter_global_clusters.md).

**RETURN TYPE:**

*Any*
