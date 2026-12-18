---
title: "list_notebook_secret_bindings() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_secret_bindings
sidebar_label: "list_notebook_secret_bindings()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Secrets explicitly bound to a Notebook (metadata only) (GET /v2/notebooks/\\{notebookId\\}/secrets). | Cloud"
sidebar_position: 232
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_secret_bindings()

List Secrets explicitly bound to a Notebook (metadata only) (GET /v2/notebooks/\{notebookId\}/secrets).

## Request syntax\{#request-syntax}

```python
list_notebook_secret_bindings(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/secrets`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
