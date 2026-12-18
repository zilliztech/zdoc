---
title: "release() | Cloud"
slug: /cloud-sdk/services/milvus/partitions/release
sidebar_label: "release()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Release one or more partitions from memory. | Cloud"
sidebar_position: 350
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# release()

Release one or more partitions from memory.

## Request syntax\{#request-syntax}

```python
release(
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
