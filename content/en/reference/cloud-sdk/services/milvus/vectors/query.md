---
title: "query() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/query
sidebar_label: "query()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Query entities using a boolean scalar filter expression. | Cloud"
sidebar_position: 380
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# query()

Query entities using a boolean scalar filter expression.

## Request syntax\{#request-syntax}

```python
query(
    collection_name: str,
    filter: str,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **filter** (*str*) -

    **[REQUIRED]**
- **limit** (*int | None*) -
- **output_fields** (*Sequence[str] | None*) -
- **partition_names** (*Sequence[str] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
