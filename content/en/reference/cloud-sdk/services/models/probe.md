---
title: "probe() | Cloud"
slug: /cloud-sdk/services/models/probe
sidebar_label: "probe()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Probe connectivity and capability for an upstream model credential or endpoint (`POST /v2/models/probe`). | Cloud"
sidebar_position: 388
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# probe()

Probe connectivity and capability for an upstream model credential or endpoint (`POST /v2/models/probe`).

## Request syntax\{#request-syntax}

```python
probe(
    capability: str,
    provider: str,
    upstream_model: str,
    mode: str | None = None,
    credential_id: str | None = None,
    auth_type: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    dimension: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **capability** (*str*) -

    **[REQUIRED]**
- **provider** (*str*) -

    **[REQUIRED]**
- **upstream_model** (*str*) -

    **[REQUIRED]**
- **mode** (*str | None*) -
- **credential_id** (*str | None*) -
- **auth_type** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **api_key** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -
- **dimension** (*int | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
