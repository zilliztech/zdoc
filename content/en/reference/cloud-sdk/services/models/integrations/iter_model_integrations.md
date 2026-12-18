---
title: "iter_model_integrations() | Cloud"
slug: /cloud-sdk/services/models/integrations/iter_model_integrations
sidebar_label: "iter_model_integrations()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_model_integrations across pages. | Cloud"
sidebar_position: 425
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_model_integrations()

Iterate all items from list_model_integrations across pages.

## Request syntax\{#request-syntax}

```python
iter_model_integrations(
    project_id: str,
    current_page: int,
    page_size: int,
    provider: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **current_page** (*int*) -

    **[REQUIRED]**
- **page_size** (*int*) -

    **[REQUIRED]**
- **provider** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
