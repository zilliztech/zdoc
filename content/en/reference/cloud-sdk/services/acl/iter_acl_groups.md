---
title: "iter_acl_groups() | Cloud"
slug: /cloud-sdk/services/acl/iter_acl_groups
sidebar_label: "iter_acl_groups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_acl_groups across pages. | Cloud"
sidebar_position: 18
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_acl_groups()

Iterate all items from list_acl_groups across pages.

## Request syntax\{#request-syntax}

```python
iter_acl_groups(
    current_page: int,
    page_size: int,
    group_name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **group_name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
