---
title: "describe_storage_integration() | Cloud"
slug: /cloud-sdk/services/storage_integrations/describe_storage_integration
sidebar_label: "describe_storage_integration()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe Storage Integration (GET /v2/storageIntegrations/\\{integrationId\\}). | Cloud"
sidebar_position: 166
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# describe_storage_integration()

Describe Storage Integration (GET /v2/storageIntegrations/\{integrationId\}).

## Request syntax\{#request-syntax}

```python
describe_storage_integration(
    integration_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/storageIntegrations/{integrationId}`

**PARAMETERS:**

- **integration_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
