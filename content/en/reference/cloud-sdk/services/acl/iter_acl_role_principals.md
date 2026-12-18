---
title: "iter_acl_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/iter_acl_role_principals
sidebar_label: "iter_acl_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_acl_role_principals across pages. | Cloud"
sidebar_position: 19
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_acl_role_principals()

Iterate all items from list_acl_role_principals across pages.

## Request syntax\{#request-syntax}

```python
iter_acl_role_principals(
    role_id: str,
    current_page: int,
    page_size: int,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
