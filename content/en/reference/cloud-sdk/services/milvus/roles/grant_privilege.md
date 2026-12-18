---
title: "grant_privilege() | Cloud"
slug: /cloud-sdk/services/milvus/roles/grant_privilege
sidebar_label: "grant_privilege()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Grant a privilege or privilege group to a role. | Cloud"
sidebar_position: 355
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# grant_privilege()

Grant a privilege or privilege group to a role.

## Request syntax\{#request-syntax}

```python
grant_privilege(
    role_name: str,
    privilege: str,
    collection_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **role_name** (*str*) -

    **[REQUIRED]**
- **privilege** (*str*) -

    **[REQUIRED]**
- **collection_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
