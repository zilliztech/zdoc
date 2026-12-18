---
title: "create_acl_role() | Cloud"
slug: /cloud-sdk/services/acl/create_acl_role
sidebar_label: "create_acl_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create ACL Role (POST /v2/roles). | Cloud"
sidebar_position: 6
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_acl_role()

Create ACL Role (POST /v2/roles).

## Request syntax\{#request-syntax}

```python
create_acl_role(
    project_id: str,
    role_name: str,
    policies: list[Mapping[str, Any]],
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/roles`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **role_name** (*str*) -

    **[REQUIRED]**
- **policies** (*list[Mapping[str, Any]]*) -

    **[REQUIRED]**
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
