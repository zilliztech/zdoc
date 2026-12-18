---
title: "delete() | Cloud"
slug: /cloud-sdk/services/models/endpoints/delete
sidebar_label: "delete()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete a project-scoped model endpoint (`DELETE /v2/models/endpoints/{endpointId}`). | Cloud"
sidebar_position: 399
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete()

Delete a project-scoped model endpoint (`DELETE /v2/models/endpoints/{endpointId}`).

## Request syntax\{#request-syntax}

```python
delete(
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
