---
title: "create_role() | Cloud"
slug: /cloud-sdk/services/acl/create_role
sidebar_label: "create_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a custom project-scoped ACL role (POST /v2/roles). | Cloud"
sidebar_position: 7
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_role()

Create a custom project-scoped ACL role (POST /v2/roles).

## Request syntax\{#request-syntax}

```python
create_role(
    project_id: str,
    role_name: str,
    policies: Sequence[Mapping[str, Any]],
    description: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **role_name** (*str*) -

    **[REQUIRED]**
- **policies** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**
- **description** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
