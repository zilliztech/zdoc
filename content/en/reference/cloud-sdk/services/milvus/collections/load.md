---
title: "load() | Cloud"
slug: /cloud-sdk/services/milvus/collections/load
sidebar_label: "load()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Load a collection into memory for vector search and query operations. | Cloud"
sidebar_position: 326
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# load()

Load a collection into memory for vector search and query operations.

## Request syntax\{#request-syntax}

```python
load(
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
