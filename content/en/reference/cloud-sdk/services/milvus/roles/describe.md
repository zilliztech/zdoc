---
title: "describe() | Cloud"
slug: /cloud-sdk/services/milvus/roles/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe a role and its granted privileges. | Cloud"
sidebar_position: 353
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe a role and its granted privileges.

## Request syntax\{#request-syntax}

```python
describe(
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
