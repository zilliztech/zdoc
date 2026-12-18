---
title: "list_backups() | Cloud"
slug: /cloud-sdk/services/backups/list_backups
sidebar_label: "list_backups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Backups (GET /v2/backups). | Cloud"
sidebar_position: 53
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_backups()

List Backups (GET /v2/backups).

## Request syntax\{#request-syntax}

```python
list_backups(
    project_id: str | None = None,
    cluster_id: str | None = None,
    creation_method: str | None = None,
    backup_type: str | None = None,
    start: str | None = None,
    end: str | None = None,
    page_size: int | None = None,
    current_page: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/backups`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **cluster_id** (*str | None*) -
- **creation_method** (*str | None*) -
- **backup_type** (*str | None*) -
- **start** (*str | None*) -
- **end** (*str | None*) -
- **page_size** (*int | None*) -
- **current_page** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`backups`, count=`count`

**ITERATION:** `iter_backups(...)` walks every page of this operation — see [`iter_backups()`](./iter_backups.md).

**RETURN TYPE:**

*Any*
