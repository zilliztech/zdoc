---
title: "rename() | Cloud"
slug: /cloud-sdk/services/milvus/collections/rename
sidebar_label: "rename()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Rename a collection (optionally moving it into new_db_name). | Cloud"
sidebar_position: 328
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rename()

Rename a collection (optionally moving it into new_db_name).

## Request syntax\{#request-syntax}

```python
rename(
    collection_name: str,
    new_collection_name: str,
    new_db_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **new_collection_name** (*str*) -

    **[REQUIRED]**
- **new_db_name** (*str | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
