---
title: "list_notebook_folders() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_folders
sidebar_label: "list_notebook_folders()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List shared Notebook folders in a project and region (all folders by default, or filtered by parentFolderId) (GET /v2/notebooks/folders). | Cloud"
sidebar_position: 231
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_folders()

List shared Notebook folders in a project and region (all folders by default, or filtered by parentFolderId) (GET /v2/notebooks/folders).

## Request syntax\{#request-syntax}

```python
list_notebook_folders(
    project_id: str | None = None,
    region_id: str | None = None,
    parent_folder_id: str | None = None,
    after_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/folders`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **parent_folder_id** (*str | None*) -
- **after_id** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_notebook_folders(...)` walks every page of this operation — see [`iter_notebook_folders()`](./iter_notebook_folders.md).

**RETURN TYPE:**

*Any*
