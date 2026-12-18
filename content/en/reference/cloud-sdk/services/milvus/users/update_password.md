---
title: "update_password() | Cloud"
slug: /cloud-sdk/services/milvus/users/update_password
sidebar_label: "update_password()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a database user password. | Cloud"
sidebar_position: 374
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_password()

Update a database user password.

## Request syntax\{#request-syntax}

```python
update_password(
    user_name: str,
    password: str,
    new_password: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **user_name** (*str*) -

    **[REQUIRED]**
- **password** (*str*) -

    **[REQUIRED]**
- **new_password** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
