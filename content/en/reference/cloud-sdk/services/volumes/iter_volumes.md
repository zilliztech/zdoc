---
title: "iter_volumes() | Cloud"
slug: /cloud-sdk/services/volumes/iter_volumes
sidebar_label: "iter_volumes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_volumes across pages. | Cloud"
sidebar_position: 486
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_volumes()

Iterate all items from list_volumes across pages.

## Request syntax\{#request-syntax}

```python
iter_volumes(
    project_id: str | None = None,
    page_size: int | None = None,
    current_page: int | None = None,
    type: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **page_size** (*int | None*) -
- **current_page** (*int | None*) -
- **type** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
