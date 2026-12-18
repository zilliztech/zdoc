---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/roles/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a new access-control role. | Cloud"
sidebar_position: 352
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a new access-control role.

## Request syntax\{#request-syntax}

```python
create(
    role_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **role_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
