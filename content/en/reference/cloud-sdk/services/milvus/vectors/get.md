---
title: "get() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/get
sidebar_label: "get()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve entities by primary key ID(s). | Cloud"
sidebar_position: 377
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get()

Retrieve entities by primary key ID(s).

## Request syntax\{#request-syntax}

```python
get(
    collection_name: str,
    id: Sequence[int | str] | int | str,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **id** (*Sequence[int | str] | int | str*) -

    **[REQUIRED]**
- **output_fields** (*Sequence[str] | None*) -
- **partition_names** (*Sequence[str] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
