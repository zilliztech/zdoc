---
title: "create_storage_integration() | Cloud"
slug: /cloud-sdk/services/storage_integrations/create_storage_integration
sidebar_label: "create_storage_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Storage Integration (POST /v2/storageIntegrations). | Cloud"
sidebar_position: 164
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_storage_integration()

Create Storage Integration (POST /v2/storageIntegrations).

## Request syntax\{#request-syntax}

```python
create_storage_integration(
    name: str,
    bucket_name: str,
    project_id: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    external_cred: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations`

**PARAMETERS:**

- **name** (*str*) -

    **[REQUIRED]**
- **bucket_name** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **description** (*str | None*) -
- **region_id** (*str | None*) -
- **external_cred** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
