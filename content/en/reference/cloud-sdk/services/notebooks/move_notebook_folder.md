---
title: "move_notebook_folder() | Cloud"
slug: /cloud-sdk/services/notebooks/move_notebook_folder
sidebar_label: "move_notebook_folder()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Move a shared Notebook folder to another parent folder or project root (POST /v2/notebooks/folders/\\{folderId\\}/move). | Cloud"
sidebar_position: 249
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# move_notebook_folder()

Move a shared Notebook folder to another parent folder or project root (POST /v2/notebooks/folders/\{folderId\}/move).

## Request syntax\{#request-syntax}

```python
move_notebook_folder(
    folder_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    parent_folder_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/folders/{folderId}/move`

**PARAMETERS:**

- **folder_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **parent_folder_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
