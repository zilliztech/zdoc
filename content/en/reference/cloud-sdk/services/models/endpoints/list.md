---
title: "list() | Cloud"
slug: /cloud-sdk/services/models/endpoints/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List active Zilliz Proxy models and project model endpoints (`GET /v2/models/endpoints`). | Cloud"
sidebar_position: 401
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List active Zilliz Proxy models and project model endpoints (`GET /v2/models/endpoints`).

## Request syntax\{#request-syntax}

```python
list(
    capability: str | None = None,
    mode: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **capability** (*str | None*) -
- **mode** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
