---
title: "list_specs() | Cloud"
slug: /cloud-sdk/services/notebooks/list_specs
sidebar_label: "list_specs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List active compute specs available for Notebooks (or paid-only Job specs when ``job_only=True``). | Cloud"
sidebar_position: 246
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_specs()

List active compute specs available for Notebooks (or paid-only Job specs when ``job_only=True``).

## Request syntax\{#request-syntax}

```python
list_specs(
    job_only: bool = False,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> list[dict[str, Any]]
```

**PARAMETERS:**

- **job_only** (*bool*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*list[dict[str, Any]]*
