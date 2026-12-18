---
title: "drop() | Cloud"
slug: /cloud-sdk/services/milvus/databases/drop
sidebar_label: "drop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Drop an empty database. | Cloud"
sidebar_position: 332
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# drop()

Drop an empty database.

## Request syntax\{#request-syntax}

```python
drop(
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
