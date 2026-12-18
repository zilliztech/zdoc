---
title: "restore_external() | Cloud"
slug: /cloud-sdk/services/milvus/snapshots/restore_external
sidebar_label: "restore_external()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Start restoring an external snapshot (e.g. written by ray-milvus) into a new target collection. | Cloud"
sidebar_position: 366
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_external()

Start restoring an external snapshot (e.g. written by ray-milvus) into a new target collection.

## Request syntax\{#request-syntax}

```python
restore_external(
    target_collection_name: str,
    snapshot_metadata_uri: str,
    external_spec: str | Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **target_collection_name** (*str*) -

    **[REQUIRED]**
- **snapshot_metadata_uri** (*str*) -

    **[REQUIRED]**
- **external_spec** (*str | Mapping[str, Any] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
