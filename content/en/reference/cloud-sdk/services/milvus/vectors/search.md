---
title: "search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/search
sidebar_label: "search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Perform approximate nearest neighbor vector search. | Cloud"
sidebar_position: 381
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# search()

Perform approximate nearest neighbor vector search.

## Request syntax\{#request-syntax}

```python
search(
    collection_name: str,
    data: Sequence[Any],
    anns_field: str | None = None,
    limit: int | None = None,
    filter: str | None = None,
    output_fields: Sequence[str] | None = None,
    search_params: Mapping[str, Any] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **data** (*Sequence[Any]*) -

    **[REQUIRED]**
- **anns_field** (*str | None*) -
- **limit** (*int | None*) -
- **filter** (*str | None*) -
- **output_fields** (*Sequence[str] | None*) -
- **search_params** (*Mapping[str, Any] | None*) -
- **partition_names** (*Sequence[str] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
