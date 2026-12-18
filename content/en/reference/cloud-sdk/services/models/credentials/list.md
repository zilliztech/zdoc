---
title: "list() | Cloud"
slug: /cloud-sdk/services/models/credentials/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List project-scoped model credentials in a region (`GET /v2/models/credentials`). | Cloud"
sidebar_position: 395
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List project-scoped model credentials in a region (`GET /v2/models/credentials`).

## Request syntax\{#request-syntax}

```python
list(
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
