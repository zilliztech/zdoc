---
title: "list_notebook_compute_specs() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_compute_specs
sidebar_label: "list_notebook_compute_specs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List active compute specs available for Notebooks and Pipelines in a region (GET /v2/notebooks/specs). | Cloud"
sidebar_position: 230
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_compute_specs()

List active compute specs available for Notebooks and Pipelines in a region (GET /v2/notebooks/specs).

## Request syntax\{#request-syntax}

```python
list_notebook_compute_specs(
    project_id: str | None = None,
    region_id: str | None = None,
    job_only: bool | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/specs`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **job_only** (*bool | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
