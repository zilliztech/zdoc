---
title: "list_group_members() | Cloud"
slug: /cloud-sdk/services/acl/list_group_members
sidebar_label: "list_group_members()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List members of a SCIM group (GET /v2/groups/\\{groupId\\}/members). | Cloud"
sidebar_position: 29
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_group_members()

List members of a SCIM group (GET /v2/groups/\{groupId\}/members).

## Request syntax\{#request-syntax}

```python
list_group_members(
    group_id: str,
    current_page: int | None = None,
    page_size: int | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **group_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int | None*) -
- **page_size** (*int | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`members`, count=`count`

**ITERATION:** `iter_group_members(...)` walks every page of this operation — see [`iter_group_members()`](./iter_group_members.md).

**RETURN TYPE:**

*Any*
