---
title: "iter_storage_integrations() | Cloud"
slug: /cloud-sdk/services/storage_integrations/iter_storage_integrations
sidebar_label: "iter_storage_integrations()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_storage_integrations across pages. | Cloud"
sidebar_position: 168
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_storage_integrations()

Iterate all items from list_storage_integrations across pages.

## Request syntax\{#request-syntax}

```python
iter_storage_integrations(
    project_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
