---
title: "create_notebook_folder() | Cloud"
slug: /cloud-sdk/services/notebooks/create_notebook_folder
sidebar_label: "create_notebook_folder()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a shared Notebook folder in a project and region (POST /v2/notebooks/folders). | Cloud"
sidebar_position: 180
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_notebook_folder()

Create a shared Notebook folder in a project and region (POST /v2/notebooks/folders).

## Request syntax\{#request-syntax}

```python
create_notebook_folder(
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    parent_folder_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/folders`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **name** (*str | None*) -
- **parent_folder_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
