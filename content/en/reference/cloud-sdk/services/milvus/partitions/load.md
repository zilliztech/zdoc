---
title: "load() | Cloud"
slug: /cloud-sdk/services/milvus/partitions/load
sidebar_label: "load()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Load one or more partitions into memory. | Cloud"
sidebar_position: 349
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# load()

Load one or more partitions into memory.

## Request syntax\{#request-syntax}

```python
load(
    collection_name: str,
    partition_names: Sequence[str],
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **partition_names** (*Sequence[str]*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
