---
title: "list_clusters() | Cloud"
slug: /cloud-sdk/services/clusters/list_clusters
sidebar_label: "list_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Clusters (GET /v2/clusters). | Cloud"
sidebar_position: 80
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_clusters()

List Clusters (GET /v2/clusters).

## Request syntax\{#request-syntax}

```python
list_clusters(
    page_size: int | None = None,
    current_page: int | None = None,
    region_id: str | None = None,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/clusters`

**PARAMETERS:**

- **page_size** (*int | None*) -
- **current_page** (*int | None*) -
- **region_id** (*str | None*) -
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`clusters`, count=`count`

**ITERATION:** `iter_clusters(...)` walks every page of this operation — see [`iter_clusters()`](./iter_clusters.md).

**RETURN TYPE:**

*Any*
