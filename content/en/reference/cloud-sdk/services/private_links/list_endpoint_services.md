---
title: "list_endpoint_services() | Cloud"
slug: /cloud-sdk/services/private_links/list_endpoint_services
sidebar_label: "list_endpoint_services()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Endpoint Services (GET /v2/privateEndpointServices). | Cloud"
sidebar_position: 132
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_endpoint_services()

List Endpoint Services (GET /v2/privateEndpointServices).

## Request syntax\{#request-syntax}

```python
list_endpoint_services(
    project_id: str | None = None,
    region_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/privateEndpointServices`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`endpointServices`, count=`count`

**ITERATION:** `iter_endpoint_services(...)` walks every page of this operation — see [`iter_endpoint_services()`](./iter_endpoint_services.md).

**RETURN TYPE:**

*Any*
