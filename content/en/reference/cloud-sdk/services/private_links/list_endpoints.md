---
title: "list_endpoints() | Cloud"
slug: /cloud-sdk/services/private_links/list_endpoints
sidebar_label: "list_endpoints()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List PrivateLink Endpoints (GET /v2/projects/\\{projectId\\}/privateEndpoints). | Cloud"
sidebar_position: 133
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_endpoints()

List PrivateLink Endpoints (GET /v2/projects/\{projectId\}/privateEndpoints).

## Request syntax\{#request-syntax}

```python
list_endpoints(
    project_id: str,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/projects/{projectId}/privateEndpoints`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`endpoints`, count=`count`

**ITERATION:** `iter_endpoints(...)` walks every page of this operation — see [`iter_endpoints()`](./iter_endpoints.md).

**RETURN TYPE:**

*Any*
