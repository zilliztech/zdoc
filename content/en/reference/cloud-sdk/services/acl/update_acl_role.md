---
title: "update_acl_role() | Cloud"
slug: /cloud-sdk/services/acl/update_acl_role
sidebar_label: "update_acl_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update ACL Role (PUT /v2/roles/\\{roleId\\}). | Cloud"
sidebar_position: 37
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_acl_role()

Update ACL Role (PUT /v2/roles/\{roleId\}).

## Request syntax\{#request-syntax}

```python
update_acl_role(
    role_id: str,
    project_id: str | None = None,
    role_name: str | None = None,
    description: str | None = None,
    policies: list[Mapping[str, Any]] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PUT /v2/roles/{roleId}`

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **role_name** (*str | None*) -
- **description** (*str | None*) -
- **policies** (*list[Mapping[str, Any]] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
