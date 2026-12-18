---
title: "describe() | Cloud"
slug: /cloud-sdk/services/milvus/collections/describe
sidebar_label: "describe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe a collection schema and metadata. | Cloud"
sidebar_position: 319
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe()

Describe a collection schema and metadata.

## Request syntax\{#request-syntax}

```python
describe(
    collection_name: str,
    **options,
) -> Any
```

**PARAMETERS:**

- **collection_name** (*str*) -

    **[REQUIRED]**
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
