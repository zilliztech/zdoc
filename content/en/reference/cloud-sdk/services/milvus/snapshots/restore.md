---
title: "restore() | Cloud"
slug: /cloud-sdk/services/milvus/snapshots/restore
sidebar_label: "restore()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Start restoring a snapshot into a target collection. | Cloud"
sidebar_position: 365
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore()

Start restoring a snapshot into a target collection.

## Request syntax\{#request-syntax}

```python
restore(
    source_collection_name: str,
    target_collection_name: str,
    snapshot_name: str,
    source_db_name: str | None = None,
    target_db_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **source_collection_name** (*str*) -

    **[REQUIRED]**
- **target_collection_name** (*str*) -

    **[REQUIRED]**
- **snapshot_name** (*str*) -

    **[REQUIRED]**
- **source_db_name** (*str | None*) -
- **target_db_name** (*str | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
