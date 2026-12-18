---
title: "alter() | Cloud"
slug: /cloud-sdk/services/milvus/aliases/alter
sidebar_label: "alter()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Reassign an existing alias to another collection. | Cloud"
sidebar_position: 311
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# alter()

Reassign an existing alias to another collection.

## Request syntax\{#request-syntax}

```python
alter(
    collection_name: str,
    alias_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **alias_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
