---
title: "delete_endpoint() | Cloud"
slug: /cloud-sdk/services/private_links/delete_endpoint
sidebar_label: "delete_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete PrivateLink Endpoint (DELETE /v2/projects/\\{projectId\\}/privateEndpoints/\\{endpointId\\}). | Cloud"
sidebar_position: 129
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_endpoint()

Delete PrivateLink Endpoint (DELETE /v2/projects/\{projectId\}/privateEndpoints/\{endpointId\}).

## Request syntax\{#request-syntax}

```python
delete_endpoint(
    project_id: str,
    endpoint_id: str,
    region_id: str,
    gcp_project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/projects/{projectId}/privateEndpoints/{endpointId}`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **endpoint_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **gcp_project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
