---
title: "list_notebook_versions() | Cloud"
slug: /cloud-sdk/services/notebooks/list_notebook_versions
sidebar_label: "list_notebook_versions()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List saved HISTORY versions of a Notebook, newest first (GET /v2/notebooks/\\{notebookId\\}/versions). | Cloud"
sidebar_position: 235
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_notebook_versions()

List saved HISTORY versions of a Notebook, newest first (GET /v2/notebooks/\{notebookId\}/versions).

## Request syntax\{#request-syntax}

```python
list_notebook_versions(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    before_version_no: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/versions`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **before_version_no** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `before_version`, page=`before_version_no`, size=`limit`, items=`records`, cursor=`nextBeforeVersionNo`

**ITERATION:** `iter_notebook_versions(...)` walks every page of this operation — see [`iter_notebook_versions()`](./iter_notebook_versions.md).

**RETURN TYPE:**

*Any*
