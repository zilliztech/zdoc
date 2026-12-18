---
title: "list_volumes() | Cloud"
slug: /cloud-sdk/services/volumes/list_volumes
sidebar_label: "list_volumes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Volumes (GET /v2/volumes). | Cloud"
sidebar_position: 489
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_volumes()

List Volumes (GET /v2/volumes).

## Request syntax\{#request-syntax}

```python
list_volumes(
    project_id: str | None = None,
    page_size: int | None = None,
    current_page: int | None = None,
    type: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **page_size** (*int | None*) -
- **current_page** (*int | None*) -
- **type** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`volumes`, count=`count`

**ITERATION:** `iter_volumes(...)` walks every page of this operation — see [`iter_volumes()`](./iter_volumes.md).

**RETURN TYPE:**

*Any*
