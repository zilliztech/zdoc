---
title: "remove_acl_group_role() | Cloud"
slug: /cloud-sdk/services/acl/remove_acl_group_role
sidebar_label: "remove_acl_group_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Revoke Role from Group (DELETE /v2/groups/\\{groupId\\}/roles/\\{roleId\\}). | Cloud"
sidebar_position: 33
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# remove_acl_group_role()

Revoke Role from Group (DELETE /v2/groups/\{groupId\}/roles/\{roleId\}).

## Request syntax\{#request-syntax}

```python
remove_acl_group_role(
    group_id: str,
    role_id: str,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/groups/{groupId}/roles/{roleId}`

**PARAMETERS:**

- **group_id** (*str*) -

    **[REQUIRED]**
- **role_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
