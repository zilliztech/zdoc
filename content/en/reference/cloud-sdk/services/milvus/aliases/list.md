---
title: "list() | Cloud"
slug: /cloud-sdk/services/milvus/aliases/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List aliases in a database (optionally filtered by collection_name). | Cloud"
sidebar_position: 315
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List aliases in a database (optionally filtered by collection_name).

## Request syntax\{#request-syntax}

```python
list(
    collection_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
