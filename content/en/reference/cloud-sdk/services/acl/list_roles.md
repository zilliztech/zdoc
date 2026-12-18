---
title: "list_roles() | Cloud"
slug: /cloud-sdk/services/acl/list_roles
sidebar_label: "list_roles()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List ACL roles for a scope (GET /v2/roles). | Cloud"
sidebar_position: 32
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_roles()

List ACL roles for a scope (GET /v2/roles).

## Request syntax\{#request-syntax}

```python
list_roles(
    role_type: str,
    project_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **role_type** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`roles`, count=`count`

**ITERATION:** `iter_roles(...)` walks every page of this operation — see [`iter_roles()`](./iter_roles.md).

**RETURN TYPE:**

*Any*
