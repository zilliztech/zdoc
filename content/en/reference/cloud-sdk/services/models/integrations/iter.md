---
title: "iter() | Cloud"
slug: /cloud-sdk/services/models/integrations/iter
sidebar_label: "iter()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all model provider integrations in a project across pages. | Cloud"
sidebar_position: 424
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter()

Iterate all model provider integrations in a project across pages.

## Request syntax\{#request-syntax}

```python
iter(
    project_id: str | None = None,
    current_page: int = 1,
    page_size: int = 50,
    **kwargs,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **current_page** (*int*) -
- **page_size** (*int*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
