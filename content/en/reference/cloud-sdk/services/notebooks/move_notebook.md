---
title: "move_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/move_notebook
sidebar_label: "move_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Move a Notebook to another folder or project root within the same project and region (POST /v2/notebooks/\\{notebookId\\}/move). | Cloud"
sidebar_position: 248
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# move_notebook()

Move a Notebook to another folder or project root within the same project and region (POST /v2/notebooks/\{notebookId\}/move).

## Request syntax\{#request-syntax}

```python
move_notebook(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    folder_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/move`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **folder_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
