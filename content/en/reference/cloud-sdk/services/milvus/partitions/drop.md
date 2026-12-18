---
title: "drop() | Cloud"
slug: /cloud-sdk/services/milvus/partitions/drop
sidebar_label: "drop()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Drop a partition from a collection. | Cloud"
sidebar_position: 345
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# drop()

Drop a partition from a collection.

## Request syntax\{#request-syntax}

```python
drop(
    collection_name: str,
    partition_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **partition_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
