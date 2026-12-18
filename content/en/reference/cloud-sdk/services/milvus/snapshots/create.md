---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/snapshots/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a point-in-time snapshot of a collection. | Cloud"
sidebar_position: 359
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a point-in-time snapshot of a collection.

## Request syntax\{#request-syntax}

```python
create(
    collection_name: str,
    snapshot_name: str,
    description: str | None = None,
    compaction_protection_seconds: int | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **snapshot_name** (*str*) -

    **[REQUIRED]**
- **description** (*str | None*) -
- **compaction_protection_seconds** (*int | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
