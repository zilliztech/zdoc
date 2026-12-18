---
title: "generate_authorization_materials() | Cloud"
slug: /cloud-sdk/services/storage_integrations/generate_authorization_materials
sidebar_label: "generate_authorization_materials()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generate Storage Integration Authorization Materials (POST /v2/storageIntegrations/authorizationMaterials). | Cloud"
sidebar_position: 167
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# generate_authorization_materials()

Generate Storage Integration Authorization Materials (POST /v2/storageIntegrations/authorizationMaterials).

## Request syntax\{#request-syntax}

```python
generate_authorization_materials(
    project_id: str,
    region_id: str,
    bucket_name: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations/authorizationMaterials`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **bucket_name** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
