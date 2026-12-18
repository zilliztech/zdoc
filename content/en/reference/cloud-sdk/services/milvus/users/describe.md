---
title: "describe() | Cloud"
slug: /cloud-sdk/services/milvus/users/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe a database user and assigned roles. | Cloud"
sidebar_position: 369
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe a database user and assigned roles.

## Request syntax\{#request-syntax}

```python
describe(
    user_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **user_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
