---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/indexes/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create one or more indexes on a collection. | Cloud"
sidebar_position: 339
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create one or more indexes on a collection.

## Request syntax\{#request-syntax}

```python
create(
    collection_name: str | None = None,
    index_params: Sequence[Mapping[str, Any]] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -
- **index_params** (*Sequence[Mapping[str, Any]] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
