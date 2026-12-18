---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/collections/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a collection using quick mode (dimension/metric_type) or a full schema body. | Cloud"
sidebar_position: 318
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a collection using quick mode (dimension/metric_type) or a full schema body.

## Request syntax\{#request-syntax}

```python
create(
    collection_name: str | None = None,
    dimension: int | None = None,
    metric_type: str | None = None,
    id_type: str | None = None,
    auto_id: bool | None = None,
    primary_field_name: str | None = None,
    vector_field_name: str | None = None,
    schema: Mapping[str, Any] | None = None,
    index_params: Sequence[Mapping[str, Any]] | None = None,
    params: Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str | None*) -
- **dimension** (*int | None*) -
- **metric_type** (*str | None*) -
- **id_type** (*str | None*) -
- **auto_id** (*bool | None*) -
- **primary_field_name** (*str | None*) -
- **vector_field_name** (*str | None*) -
- **schema** (*Mapping[str, Any] | None*) -
- **index_params** (*Sequence[Mapping[str, Any]] | None*) -
- **params** (*Mapping[str, Any] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
