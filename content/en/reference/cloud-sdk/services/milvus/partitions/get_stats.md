---
title: "get_stats() | Cloud"
slug: /cloud-sdk/services/milvus/partitions/get_stats
sidebar_label: "get_stats()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return statistics for a partition. | Cloud"
sidebar_position: 346
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_stats()

Return statistics for a partition.

## Request syntax\{#request-syntax}

```python
get_stats(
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
