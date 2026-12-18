---
title: "delete_model_integration() | Cloud"
slug: /cloud-sdk/services/models/integrations/delete_model_integration
sidebar_label: "delete_model_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Delete Model Integration (DELETE /v2/model-integrations/\\{integrationId\\}). | Cloud"
sidebar_position: 421
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_model_integration()

Delete Model Integration (DELETE /v2/model-integrations/\{integrationId\}).

## Request syntax\{#request-syntax}

```python
delete_model_integration(
    integration_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `DELETE /v2/model-integrations/{integrationId}`

**PARAMETERS:**

- **integration_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
