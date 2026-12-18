---
title: "set_spec() | Cloud"
slug: /cloud-sdk/services/notebooks/set_spec
sidebar_label: "set_spec()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Bind or switch a Notebook's compute spec (pass ``None`` to reset to the free default tier). | Cloud"
sidebar_position: 260
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# set_spec()

Bind or switch a Notebook's compute spec (pass ``None`` to reset to the free default tier).

## Request syntax\{#request-syntax}

```python
set_spec(
    notebook_id: str,
    compute_spec_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **compute_spec_id** (*str | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
