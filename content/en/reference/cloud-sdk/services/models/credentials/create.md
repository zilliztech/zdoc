---
title: "create() | Cloud"
slug: /cloud-sdk/services/models/credentials/create
sidebar_label: "create()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a project-scoped model credential in a region (`POST /v2/models/credentials`). | Cloud"
sidebar_position: 393
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create()

Create a project-scoped model credential in a region (`POST /v2/models/credentials`).

## Request syntax\{#request-syntax}

```python
create(
    name: str,
    provider: str,
    auth_type: str,
    api_key: str | None = None,
    auth_config: Mapping[str, Any] | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **name** (*str*) -

    **[REQUIRED]**
- **provider** (*str*) -

    **[REQUIRED]**
- **auth_type** (*str*) -

    **[REQUIRED]**
- **api_key** (*str | None*) -
- **auth_config** (*Mapping[str, Any] | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
