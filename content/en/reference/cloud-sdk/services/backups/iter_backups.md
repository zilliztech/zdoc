---
title: "iter_backups() | Cloud"
slug: /cloud-sdk/services/backups/iter_backups
sidebar_label: "iter_backups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_backups across pages. | Cloud"
sidebar_position: 52
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_backups()

Iterate all items from list_backups across pages.

## Request syntax\{#request-syntax}

```python
iter_backups(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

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

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
