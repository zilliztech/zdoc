---
title: "delete_notebook_folder() | Cloud"
slug: /cloud-sdk/services/notebooks/delete_notebook_folder
sidebar_label: "delete_notebook_folder()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Soft-delete a Notebook folder (rejects non-empty folders unless recursive=true) (DELETE /v2/notebooks/folders/\\{folderId\\}). | Cloud"
sidebar_position: 185
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# delete_notebook_folder()

Soft-delete a Notebook folder (rejects non-empty folders unless recursive=true) (DELETE /v2/notebooks/folders/\{folderId\}).

## Request syntax\{#request-syntax}

```python
delete_notebook_folder(
    folder_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    recursive: bool | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `DELETE /v2/notebooks/folders/{folderId}`

**PARAMETERS:**

- **folder_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **recursive** (*bool | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
