---
title: "discover_model_endpoints() | Cloud"
slug: /cloud-sdk/services/models/gateway/discover_model_endpoints
sidebar_label: "discover_model_endpoints()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Discover callable upstream models using a saved credential or connection target (POST /v2/models/discover). | Cloud"
sidebar_position: 408
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# discover_model_endpoints()

Discover callable upstream models using a saved credential or connection target (POST /v2/models/discover).

## Request syntax\{#request-syntax}

```python
discover_model_endpoints(
    project_id: str | None = None,
    region_id: str | None = None,
    mode: str | None = None,
    provider: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/discover`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **mode** (*str | None*) -
- **provider** (*str | None*) -
- **credential_id** (*str | None*) -
- **auth_type** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **api_key** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
