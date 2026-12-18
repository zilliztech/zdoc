---
title: "hybrid_search() | Cloud"
slug: /cloud-sdk/services/milvus/vectors/hybrid_search
sidebar_label: "hybrid_search()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Perform multi-vector hybrid search with reranking. | Cloud"
sidebar_position: 378
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# hybrid_search()

Perform multi-vector hybrid search with reranking.

## Request syntax\{#request-syntax}

```python
hybrid_search(
    collection_name: str | None = None,
    search: Sequence[Mapping[str, Any]] | None = None,
    rerank: Mapping[str, Any] | None = None,
    limit: int | None = None,
    output_fields: Sequence[str] | None = None,
    partition_names: Sequence[str] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -
- **search** (*Sequence[Mapping[str, Any]] | None*) -
- **rerank** (*Mapping[str, Any] | None*) -
- **limit** (*int | None*) -
- **output_fields** (*Sequence[str] | None*) -
- **partition_names** (*Sequence[str] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
