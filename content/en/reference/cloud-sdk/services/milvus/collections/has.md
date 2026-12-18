---
title: "has() | Cloud"
slug: /cloud-sdk/services/milvus/collections/has
sidebar_label: "has()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Check whether a collection exists. | Cloud"
sidebar_position: 324
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# has()

Check whether a collection exists.

## Request syntax\{#request-syntax}

```python
has(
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
