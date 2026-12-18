---
title: "list_storage_integrations() | Cloud"
slug: /cloud-sdk/services/storage_integrations/list_storage_integrations
sidebar_label: "list_storage_integrations()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Storage Integrations (GET /v2/storageIntegrations). | Cloud"
sidebar_position: 169
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_storage_integrations()

List Storage Integrations (GET /v2/storageIntegrations).

## Request syntax\{#request-syntax}

```python
list_storage_integrations(
    project_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/storageIntegrations`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`storageIntegrations`, count=`count`

**ITERATION:** `iter_storage_integrations(...)` walks every page of this operation — see [`iter_storage_integrations()`](./iter_storage_integrations.md).

**RETURN TYPE:**

*Any*
