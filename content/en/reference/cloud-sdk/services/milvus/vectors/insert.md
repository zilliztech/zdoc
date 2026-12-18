---
title: "insert() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/insert
sidebar_label: "insert()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Insert entities into a collection. | Cloud"
sidebar_position: 379
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# insert()

Insert entities into a collection.

## Request syntax\{#request-syntax}

```python
insert(
    collection_name: str | None = None,
    data: Sequence[Mapping[str, Any]] | Mapping[str, Any] | None = None,
    partition_name: str | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -
- **data** (*Sequence[Mapping[str, Any]] | Mapping[str, Any] | None*) -
- **partition_name** (*str | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
