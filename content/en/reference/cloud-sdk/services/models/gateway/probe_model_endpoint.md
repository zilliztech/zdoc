---
title: "probe_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/probe_model_endpoint
sidebar_label: "probe_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Probe connectivity and capability for an upstream model credential or endpoint (POST /v2/models/probe). | Cloud"
sidebar_position: 414
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# probe_model_endpoint()

Probe connectivity and capability for an upstream model credential or endpoint (POST /v2/models/probe).

## Request syntax\{#request-syntax}

```python
probe_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    dimension: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/probe`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **mode** (*str | None*) -
- **capability** (*str | None*) -
- **provider** (*str | None*) -
- **upstream_model** (*str | None*) -
- **credential_id** (*str | None*) -
- **auth_type** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **api_key** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -
- **dimension** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
