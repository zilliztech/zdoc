---
title: "iter_roles() | Cloud"
slug: /cloud-sdk/services/acl/iter_roles
sidebar_label: "iter_roles()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all roles from list_roles across pages. | Cloud"
sidebar_position: 24
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_roles()

Iterate all roles from list_roles across pages.

## Request syntax\{#request-syntax}

```python
iter_roles(
    role_type: str,
    **kwargs,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **role_type** (*str*) -

    **[REQUIRED]**
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
