---
title: "update_model_credential() | Cloud"
slug: /cloud-sdk/services/models/gateway/update_model_credential
sidebar_label: "update_model_credential()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update or rotate a project-scoped model credential in a region (PATCH /v2/models/credentials/\\{credentialId\\}). | Cloud"
sidebar_position: 415
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_model_credential()

Update or rotate a project-scoped model credential in a region (PATCH /v2/models/credentials/\{credentialId\}).

## Request syntax\{#request-syntax}

```python
update_model_credential(
    credential_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    api_key: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/models/credentials/{credentialId}`

**PARAMETERS:**

- **credential_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **name** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **api_key** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
