---
title: "clone_notebook() | Cloud"
slug: /cloud-sdk/services/notebooks/clone_notebook
sidebar_label: "clone_notebook()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Clone an existing Notebook (cells, compute spec, and default environment) into a new Notebook (POST /v2/notebooks/\\{notebookId\\}/clone). | Cloud"
sidebar_position: 178
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# clone_notebook()

Clone an existing Notebook (cells, compute spec, and default environment) into a new Notebook (POST /v2/notebooks/\{notebookId\}/clone).

## Request syntax\{#request-syntax}

```python
clone_notebook(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    name: str | None = None,
    folder_id: str | None = None,
    version_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/clone`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_id** (*str | None*) -
- **name** (*str | None*) -
- **folder_id** (*str | None*) -
- **version_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
