---
title: "create() | Cloud"
slug: /cloud-sdk/services/models/endpoints/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a project-scoped OWN_KEY or OWN_MODEL endpoint (`POST /v2/models/endpoints`). | Cloud"
sidebar_position: 398
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a project-scoped OWN_KEY or OWN_MODEL endpoint (`POST /v2/models/endpoints`).

## Request syntax\{#request-syntax}

```python
create(
    model_name: str,
    mode: str,
    capability: str,
    provider: str,
    upstream_model: str,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **model_name** (*str*) -

    **[REQUIRED]**
- **mode** (*str*) -

    **[REQUIRED]**
- **capability** (*str*) -

    **[REQUIRED]**
- **provider** (*str*) -

    **[REQUIRED]**
- **upstream_model** (*str*) -

    **[REQUIRED]**
- **credential_id** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -
- **exposure** (*str | None*) -
- **rpm_limit** (*int | None*) -
- **tpm_limit** (*int | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
