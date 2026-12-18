---
title: "remove_member_acl_role() | Cloud"
slug: /cloud-sdk/services/acl/remove_member_acl_role
sidebar_label: "remove_member_acl_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Revoke Role from Member (DELETE /v2/members/\\{user_id\\}/roles/\\{roleId\\}). | Cloud"
sidebar_position: 35
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# remove_member_acl_role()

Revoke Role from Member (DELETE /v2/members/\{user_id\}/roles/\{roleId\}).

## Request syntax\{#request-syntax}

```python
remove_member_acl_role(
    user_id: str,
    role_id: str,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/members/{user_id}/roles/{roleId}`

**PARAMETERS:**

- **user_id** (*str*) -

    **[REQUIRED]**
- **role_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
