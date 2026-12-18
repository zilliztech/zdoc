---
title: "iter_role_principals() | Cloud"
slug: /cloud-sdk/services/acl/iter_role_principals
sidebar_label: "iter_role_principals()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all principals from list_role_principals across pages. | Cloud"
sidebar_position: 23
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_role_principals()

Iterate all principals from list_role_principals across pages.

## Request syntax\{#request-syntax}

```python
iter_role_principals(
    role_id: str,
    **kwargs,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **role_id** (*str*) -

    **[REQUIRED]**
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
