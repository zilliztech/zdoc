---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/aliases/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create an alias pointing to a collection. | Cloud"
sidebar_position: 312
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create an alias pointing to a collection.

## Request syntax\{#request-syntax}

```python
create(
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
