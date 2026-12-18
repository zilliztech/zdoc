---
title: "list_acl_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/list_acl_role_principals
sidebar_label: "list_acl_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List ACL Role Principals (GET /v2/roles/\\{roleId\\}/principals). | Cloud"
sidebar_position: 27
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_acl_role_principals()

List ACL Role Principals (GET /v2/roles/\{roleId\}/principals).

## Request syntax\{#request-syntax}

```python
list_acl_role_principals(
    role_id: str,
    current_page: int,
    page_size: int,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/roles/{roleId}/principals`

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`principals`, count=`count`

**ITERATION:** `iter_acl_role_principals(...)` walks every page of this operation — see [`iter_acl_role_principals()`](./iter_acl_role_principals.md).

**RETURN TYPE:**

*Any*
