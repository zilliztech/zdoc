---
title: "trust_identity() | Cloud"
slug: /cloud-sdk/services/models/trust_identity
sidebar_label: "trust_identity()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs (`GET /v2/models/trust-identity`). | Cloud"
sidebar_position: 390
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# trust_identity()

Read cross-cloud IAM/OIDC trust identity and outbound NAT EIPs (`GET /v2/models/trust-identity`).

## Request syntax\{#request-syntax}

```python
trust_identity(
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
