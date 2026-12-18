---
title: "delete_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/delete_model_endpoint
sidebar_label: "delete_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete a project-scoped model endpoint in a region (DELETE /v2/models/endpoints/\\{endpointId\\}). | Cloud"
sidebar_position: 407
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_model_endpoint()

Delete a project-scoped model endpoint in a region (DELETE /v2/models/endpoints/\{endpointId\}).

## Request syntax\{#request-syntax}

```python
delete_model_endpoint(
    endpoint_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `DELETE /v2/models/endpoints/{endpointId}`

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
