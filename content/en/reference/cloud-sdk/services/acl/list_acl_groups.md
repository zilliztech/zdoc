---
title: "list_acl_groups() | Cloud"
slug: /cloud-sdk/services/acl/list_acl_groups
sidebar_label: "list_acl_groups()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List SCIM Groups (GET /v2/groups). | Cloud"
sidebar_position: 26
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_acl_groups()

List SCIM Groups (GET /v2/groups).

## Request syntax\{#request-syntax}

```python
list_acl_groups(
    current_page: int,
    page_size: int,
    group_name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/groups`

**PARAMETERS:**

- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **group_name** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`groups`, count=`count`

**ITERATION:** `iter_acl_groups(...)` walks every page of this operation — see [`iter_acl_groups()`](./iter_acl_groups.md).

**RETURN TYPE:**

*Any*
