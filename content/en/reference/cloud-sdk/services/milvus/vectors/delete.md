---
title: "delete() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/delete
sidebar_label: "delete()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete entities matching a filter expression. | Cloud"
sidebar_position: 376
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete()

Delete entities matching a filter expression.

## Request syntax\{#request-syntax}

```python
delete(
    collection_name: str,
    filter: str,
    partition_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **filter** (*str*) -

    **[REQUIRED]**
- **partition_name** (*str | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
