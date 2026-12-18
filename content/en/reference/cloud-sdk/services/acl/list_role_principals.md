---
title: "list_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/list_role_principals
sidebar_label: "list_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List principals bound to a role (GET /v2/roles/\\{roleId\\}/principals). | Cloud"
sidebar_position: 31
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_role_principals()

List principals bound to a role (GET /v2/roles/\{roleId\}/principals).

## Request syntax\{#request-syntax}

```python
list_role_principals(
    role_id: str,
    project_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`principals`, count=`count`

**ITERATION:** `iter_role_principals(...)` walks every page of this operation — see [`iter_role_principals()`](./iter_role_principals.md).

**RETURN TYPE:**

*Any*
