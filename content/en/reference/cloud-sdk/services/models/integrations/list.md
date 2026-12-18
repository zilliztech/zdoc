---
title: "list() | Cloud"
slug: /cloud-sdk/services/models/integrations/list
sidebar_label: "list()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List model provider integrations in a project. | Cloud"
sidebar_position: 426
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list()

List model provider integrations in a project.

## Request syntax\{#request-syntax}

```python
list(
    project_id: str | None = None,
    current_page: int = 1,
    page_size: int = 10,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **current_page** (*int*) -
- **page_size** (*int*) -
- **kwargs** -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
