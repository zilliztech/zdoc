---
title: "delete_acl_role() | Cloud"
slug: /cloud-sdk/services/acl/delete_acl_role
sidebar_label: "delete_acl_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete ACL Role (DELETE /v2/roles/\\{roleId\\}). | Cloud"
sidebar_position: 8
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_acl_role()

Delete ACL Role (DELETE /v2/roles/\{roleId\}).

## Request syntax\{#request-syntax}

```python
delete_acl_role(
    role_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/roles/{roleId}`

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
