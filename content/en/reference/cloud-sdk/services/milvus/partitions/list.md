---
title: "list() | Cloud"
slug: /cloud-sdk/services/milvus/partitions/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List all partition names in a collection. | Cloud"
sidebar_position: 348
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List all partition names in a collection.

## Request syntax\{#request-syntax}

```python
list(
    collection_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
