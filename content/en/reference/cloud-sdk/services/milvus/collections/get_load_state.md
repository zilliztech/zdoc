---
title: "get_load_state() | Cloud"
slug: /cloud-sdk/services/milvus/collections/get_load_state
sidebar_label: "get_load_state()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return the current load state of a collection. | Cloud"
sidebar_position: 322
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_load_state()

Return the current load state of a collection.

## Request syntax\{#request-syntax}

```python
get_load_state(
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
