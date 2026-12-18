---
title: "get_draft_dependencies() | Cloud"
slug: /cloud-sdk/services/notebooks/get_draft_dependencies
sidebar_label: "get_draft_dependencies()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Return the Notebook's declared Python dependencies and their locked versions. | Cloud"
sidebar_position: 192
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_draft_dependencies()

Return the Notebook's declared Python dependencies and their locked versions.

## Request syntax\{#request-syntax}

```python
get_draft_dependencies(
    notebook_id: str,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
