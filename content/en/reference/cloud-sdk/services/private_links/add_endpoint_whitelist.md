---
title: "add_endpoint_whitelist() | Cloud"
slug: /cloud-sdk/services/private_links/add_endpoint_whitelist
sidebar_label: "add_endpoint_whitelist()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Add PrivateLink Endpoint Whitelist (POST /v2/projects/\\{projectId\\}/privateEndpointWhitelist). | Cloud"
sidebar_position: 127
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# add_endpoint_whitelist()

Add PrivateLink Endpoint Whitelist (POST /v2/projects/\{projectId\}/privateEndpointWhitelist).

## Request syntax\{#request-syntax}

```python
add_endpoint_whitelist(
    project_id: str,
    region_id: str,
    outer_user_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/privateEndpointWhitelist`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **outer_user_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
