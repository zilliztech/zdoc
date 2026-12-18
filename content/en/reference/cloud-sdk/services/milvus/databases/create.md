---
title: "create() | Cloud"
slug: /cloud-sdk/services/milvus/databases/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a new database. | Cloud"
sidebar_position: 330
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a new database.

## Request syntax\{#request-syntax}

```python
create(
    db_name: str | None = None,
    properties: Mapping[str, Any] | None = None,
    **options,
) -> Any
```

**PARAMETERS:**

- **db_name** (*str | None*) -
- **properties** (*Mapping[str, Any] | None*) -
- **options** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
