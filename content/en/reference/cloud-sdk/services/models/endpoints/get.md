---
title: "get() | Cloud"
slug: /cloud-sdk/services/models/endpoints/get
sidebar_label: "get()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read a model endpoint by ID (`GET /v2/models/endpoints/{endpointId}`). | Cloud"
sidebar_position: 400
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get()

Read a model endpoint by ID (`GET /v2/models/endpoints/{endpointId}`).

## Request syntax\{#request-syntax}

```python
get(
    endpoint_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
