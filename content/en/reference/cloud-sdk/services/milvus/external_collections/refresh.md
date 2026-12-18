---
title: "refresh() | Cloud"
slug: /cloud-sdk/services/milvus/external_collections/refresh
sidebar_label: "refresh()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Trigger a refresh job for an external collection. | Cloud"
sidebar_position: 337
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# refresh()

Trigger a refresh job for an external collection.

## Request syntax\{#request-syntax}

```python
refresh(
    collection_name: str,
    external_source: str | None = None,
    external_spec: str | Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **external_source** (*str | None*) -
- **external_spec** (*str | Mapping[str, Any] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
