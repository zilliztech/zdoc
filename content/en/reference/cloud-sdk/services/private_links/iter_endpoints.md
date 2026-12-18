---
title: "iter_endpoints() | Cloud"
slug: /cloud-sdk/services/private_links/iter_endpoints
sidebar_label: "iter_endpoints()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_endpoints across pages. | Cloud"
sidebar_position: 131
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_endpoints()

Iterate all items from list_endpoints across pages.

## Request syntax\{#request-syntax}

```python
iter_endpoints(
    project_id: str,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
