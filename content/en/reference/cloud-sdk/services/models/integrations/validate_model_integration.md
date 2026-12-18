---
title: "validate_model_integration() | Cloud"
slug: /cloud-sdk/services/models/integrations/validate_model_integration
sidebar_label: "validate_model_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Validate Model Integration (POST /v2/model-integrations/validate). | Cloud"
sidebar_position: 431
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# validate_model_integration()

Validate Model Integration (POST /v2/model-integrations/validate).

## Request syntax\{#request-syntax}

```python
validate_model_integration(
    project_id: str,
    provider: str,
    config: Mapping[str, Any],
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/model-integrations/validate`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **provider** (*str*) -

    **[REQUIRED]**
- **config** (*Mapping[str, Any]*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
