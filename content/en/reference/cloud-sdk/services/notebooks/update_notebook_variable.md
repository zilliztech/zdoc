---
title: "update_notebook_variable() | Cloud"
slug: /cloud-sdk/services/notebooks/update_notebook_variable
sidebar_label: "update_notebook_variable()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a project-scoped plaintext Variable (PATCH /v2/notebooks/variables/\\{variableId\\}). | Cloud"
sidebar_position: 266
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_notebook_variable()

Update a project-scoped plaintext Variable (PATCH /v2/notebooks/variables/\{variableId\}).

## Request syntax\{#request-syntax}

```python
update_notebook_variable(
    variable_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    value: str | None = None,
    description: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/notebooks/variables/{variableId}`

**PARAMETERS:**

- **variable_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **value** (*str | None*) -
- **description** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
