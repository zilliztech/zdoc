---
title: "describe() | Cloud"
slug: /cloud-sdk/services/milvus/databases/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe database properties and configuration. | Cloud"
sidebar_position: 331
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe database properties and configuration.

## Request syntax\{#request-syntax}

```python
describe(
    db_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **db_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
