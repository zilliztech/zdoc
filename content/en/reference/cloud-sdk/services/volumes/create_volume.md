---
title: "create_volume() | Cloud"
slug: /cloud-sdk/services/volumes/create_volume
sidebar_label: "create_volume()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Volume (POST /v2/volumes/create). | Cloud"
sidebar_position: 478
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_volume()

Create Volume (POST /v2/volumes/create).

## Request syntax\{#request-syntax}

```python
create_volume(
    project_id: str,
    region_id: str,
    volume_name: str,
    type: str | None = None,
    description: str | None = None,
    storage_integration_id: str | None = None,
    path: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/volumes/create`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **volume_name** (*str*) -

    **[REQUIRED]**
- **type** (*str | None*) -
- **description** (*str | None*) -
- **storage_integration_id** (*str | None*) -
- **path** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
