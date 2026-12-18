---
title: "describe_model_integration() | Cloud"
slug: /cloud-sdk/services/models/integrations/describe_model_integration
sidebar_label: "describe_model_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe Model Integration (GET /v2/model-integrations/\\{integrationId\\}). | Cloud"
sidebar_position: 422
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe_model_integration()

Describe Model Integration (GET /v2/model-integrations/\{integrationId\}).

## Request syntax\{#request-syntax}

```python
describe_model_integration(
    integration_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/model-integrations/{integrationId}`

**PARAMETERS:**

- **integration_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
