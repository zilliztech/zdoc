---
title: "update_role() | Cloud"
slug: /cloud-sdk/services/acl/update_role
sidebar_label: "update_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a custom ACL role (PUT /v2/roles/\\{roleId\\}). | Cloud"
sidebar_position: 38
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_role()

Update a custom ACL role (PUT /v2/roles/\{roleId\}).

## Request syntax\{#request-syntax}

```python
update_role(
    role_id: str,
    project_id: str | None = None,
    role_name: str | None = None,
    description: str | None = None,
    policies: Sequence[Mapping[str, Any]] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **role_name** (*str | None*) -
- **description** (*str | None*) -
- **policies** (*Sequence[Mapping[str, Any]] | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
