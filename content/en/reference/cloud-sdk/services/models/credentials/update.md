---
title: "update() | Cloud"
slug: /cloud-sdk/services/models/credentials/update
sidebar_label: "update()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update or rotate a project-scoped model credential (`PATCH /v2/models/credentials/{credentialId}`). | Cloud"
sidebar_position: 396
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update()

Update or rotate a project-scoped model credential (`PATCH /v2/models/credentials/{credentialId}`).

## Request syntax\{#request-syntax}

```python
update(
    credential_id: str,
    name: str | None = None,
    api_key: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **credential_id** (*str*) -

    **[REQUIRED]**
- **name** (*str | None*) -
- **api_key** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
