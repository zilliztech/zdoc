---
title: "validate_storage_integration() | Cloud"
slug: /cloud-sdk/services/storage_integrations/validate_storage_integration
sidebar_label: "validate_storage_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Validate Storage Integration (POST /v2/storageIntegrations/validate). | Cloud"
sidebar_position: 170
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# validate_storage_integration()

Validate Storage Integration (POST /v2/storageIntegrations/validate).

## Request syntax\{#request-syntax}

```python
validate_storage_integration(
    project_id: str,
    region_id: str,
    bucket_name: str,
    external_cred: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/storageIntegrations/validate`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **region_id** (*str*) -

    **[REQUIRED]**
- **bucket_name** (*str*) -

    **[REQUIRED]**
- **external_cred** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
