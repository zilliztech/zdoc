---
title: "update() | Cloud"
slug: /cloud-sdk/services/models/endpoints/update
sidebar_label: "update()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a project-scoped model endpoint (`PATCH /v2/models/endpoints/{endpointId}`). | Cloud"
sidebar_position: 402
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update()

Update a project-scoped model endpoint (`PATCH /v2/models/endpoints/{endpointId}`).

## Request syntax\{#request-syntax}

```python
update(
    endpoint_id: str,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    status: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **endpoint_id** (*str*) -

    **[REQUIRED]**
- **upstream_model** (*str | None*) -
- **credential_id** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -
- **exposure** (*str | None*) -
- **status** (*str | None*) -
- **rpm_limit** (*int | None*) -
- **tpm_limit** (*int | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
