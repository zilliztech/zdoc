---
title: "upsert() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/upsert
sidebar_label: "upsert()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Upsert (insert or overwrite) entities in a collection. | Cloud"
sidebar_position: 382
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# upsert()

Upsert (insert or overwrite) entities in a collection.

## Request syntax\{#request-syntax}

```python
upsert(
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
