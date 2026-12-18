---
title: "list_model_integrations() | Cloud"
slug: /cloud-sdk/services/models/integrations/list_model_integrations
sidebar_label: "list_model_integrations()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Model Integrations (GET /v2/model-integrations). | Cloud"
sidebar_position: 427
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_model_integrations()

List Model Integrations (GET /v2/model-integrations).

## Request syntax\{#request-syntax}

```python
list_model_integrations(
    project_id: str,
    current_page: int,
    page_size: int,
    provider: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/model-integrations`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **provider** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`modelIntegrations`, count=`count`

**ITERATION:** `iter_model_integrations(...)` walks every page of this operation — see [`iter_model_integrations()`](./iter_model_integrations.md).

**RETURN TYPE:**

*Any*
