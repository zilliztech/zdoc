---
title: "update_notebook_compute_spec() | Cloud"
slug: /cloud-sdk/services/notebooks/update_notebook_compute_spec
sidebar_label: "update_notebook_compute_spec()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Bind or switch a Notebook's compute spec (restarts an active idle session) (PATCH /v2/notebooks/\\{notebookId\\}/spec). | Cloud"
sidebar_position: 265
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_notebook_compute_spec()

Bind or switch a Notebook's compute spec (restarts an active idle session) (PATCH /v2/notebooks/\{notebookId\}/spec).

## Request syntax\{#request-syntax}

```python
update_notebook_compute_spec(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    compute_spec_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/notebooks/{notebookId}/spec`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **compute_spec_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
