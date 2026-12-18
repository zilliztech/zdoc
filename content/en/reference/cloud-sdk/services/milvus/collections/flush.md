---
title: "flush() | Cloud"
slug: /cloud-sdk/services/milvus/collections/flush
sidebar_label: "flush()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Seal and persist buffered segments for a collection. | Cloud"
sidebar_position: 321
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# flush()

Seal and persist buffered segments for a collection.

## Request syntax\{#request-syntax}

```python
flush(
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
