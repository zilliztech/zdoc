---
title: "get_member_acl_roles() | Cloud"
slug: /cloud-sdk/services/acl/get_member_acl_roles
sidebar_label: "get_member_acl_roles()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Member Roles (GET /v2/members/\\{user_id\\}/roles). | Cloud"
sidebar_position: 14
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_member_acl_roles()

List Member Roles (GET /v2/members/\{user_id\}/roles).

## Request syntax\{#request-syntax}

```python
get_member_acl_roles(
    user_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/members/{user_id}/roles`

**PARAMETERS:**

- **user_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
