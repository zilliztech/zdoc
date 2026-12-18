---
title: "create_model_endpoint() | Cloud"
slug: /cloud-sdk/services/models/gateway/create_model_endpoint
sidebar_label: "create_model_endpoint()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a project-scoped OWN_KEY or OWN_MODEL endpoint in a region (POST /v2/models/endpoints). | Cloud"
sidebar_position: 405
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_model_endpoint()

Create a project-scoped OWN_KEY or OWN_MODEL endpoint in a region (POST /v2/models/endpoints).

## Request syntax\{#request-syntax}

```python
create_model_endpoint(
    project_id: str | None = None,
    region_id: str | None = None,
    model_name: str | None = None,
    mode: str | None = None,
    capability: str | None = None,
    provider: str | None = None,
    upstream_model: str | None = None,
    credential_id: str | None = None,
    endpoint_url: str | None = None,
    vendor_region: str | None = None,
    exposure: str | None = None,
    rpm_limit: int | None = None,
    tpm_limit: int | None = None,
    tags: list[str] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/models/endpoints`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **model_name** (*str | None*) -
- **mode** (*str | None*) -
- **capability** (*str | None*) -
- **provider** (*str | None*) -
- **upstream_model** (*str | None*) -
- **credential_id** (*str | None*) -
- **endpoint_url** (*str | None*) -
- **vendor_region** (*str | None*) -
- **exposure** (*str | None*) -
- **rpm_limit** (*int | None*) -
- **tpm_limit** (*int | None*) -
- **tags** (*list[str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
