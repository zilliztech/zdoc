---
title: "list_notebooks() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebooks
sidebar_label: "list_notebooks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Notebooks in a project and region (GET /v2/notebooks). | Cloud"
sidebar_position: 236
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebooks()

List Notebooks in a project and region (GET /v2/notebooks).

## Request syntax\{#request-syntax}

```python
list_notebooks(
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    folder_id: str | None = None,
    include_subfolders: bool | None = None,
    search: str | None = None,
    created_by: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **after_id** (*str | None*) -
- **page** (*int | None*) -
- **limit** (*int | None*) -
- **folder_id** (*str | None*) -
- **include_subfolders** (*bool | None*) -
- **search** (*str | None*) -
- **created_by** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_notebooks(...)` walks every page of this operation — see [`iter_notebooks()`](./iter_notebooks.md).

**RETURN TYPE:**

*Any*
