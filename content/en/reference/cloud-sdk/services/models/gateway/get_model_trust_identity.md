---
title: "get_model_trust_identity() | Cloud"
slug: /cloud-sdk/services/models/gateway/get_model_trust_identity
sidebar_label: "get_model_trust_identity()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs for a project in a region (GET /v2/models/trust-identity). | Cloud"
sidebar_position: 410
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_model_trust_identity()

Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs for a project in a region (GET /v2/models/trust-identity).

## Request syntax\{#request-syntax}

```python
get_model_trust_identity(
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/models/trust-identity`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
