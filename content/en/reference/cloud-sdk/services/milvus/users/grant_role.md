---
title: "grant_role() | Cloud"
slug: /cloud-sdk/services/milvus/users/grant_role
sidebar_label: "grant_role()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Grant a role to a database user. | Cloud"
sidebar_position: 371
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# grant_role()

Grant a role to a database user.

## Request syntax\{#request-syntax}

```python
grant_role(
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
