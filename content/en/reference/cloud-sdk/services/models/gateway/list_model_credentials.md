---
title: "list_model_credentials() | Cloud"
slug: /cloud-sdk/services/models/gateway/list_model_credentials
sidebar_label: "list_model_credentials()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List project-scoped model credentials in a region (GET /v2/models/credentials). | Cloud"
sidebar_position: 412
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_model_credentials()

List project-scoped model credentials in a region (GET /v2/models/credentials).

## Request syntax\{#request-syntax}

```python
list_model_credentials(
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/models/credentials`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
