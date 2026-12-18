---
title: "list_acl_group_members() | Cloud"
slug: /cloud-sdk/services/acl/list_acl_group_members
sidebar_label: "list_acl_group_members()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Group Members (GET /v2/groups/\\{groupId\\}/members). | Cloud"
sidebar_position: 25
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_acl_group_members()

List Group Members (GET /v2/groups/\{groupId\}/members).

## Request syntax\{#request-syntax}

```python
list_acl_group_members(
    group_id: str,
    current_page: int,
    page_size: int,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/groups/{groupId}/members`

**PARAMETERS:**

- **group_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`members`, count=`count`

**ITERATION:** `iter_acl_group_members(...)` walks every page of this operation — see [`iter_acl_group_members()`](./iter_acl_group_members.md).

**RETURN TYPE:**

*Any*
