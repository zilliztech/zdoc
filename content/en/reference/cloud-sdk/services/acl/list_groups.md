---
title: "list_groups() | Cloud"
slug: /cloud-sdk/services/acl/list_groups
sidebar_label: "list_groups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List organization SCIM groups (GET /v2/groups). | Cloud"
sidebar_position: 30
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_groups()

List organization SCIM groups (GET /v2/groups).

## Request syntax\{#request-syntax}

```python
list_groups(
    group_name: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **group_name** (*str | None*) -
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`groups`, count=`count`

**ITERATION:** `iter_groups(...)` walks every page of this operation — see [`iter_groups()`](./iter_groups.md).

**RETURN TYPE:**

*Any*
