---
title: "revoke_role() | Cloud"
slug: /cloud-sdk/services/milvus/users/revoke_role
sidebar_label: "revoke_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Revoke a role from a database user. | Cloud"
sidebar_position: 373
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# revoke_role()

Revoke a role from a database user.

## Request syntax\{#request-syntax}

```python
revoke_role(
    user_name: str,
    role_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **user_name** (*str*) -

    **[REQUIRED]**
- **role_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
