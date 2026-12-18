---
title: "iter_notebooks() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_notebooks
sidebar_label: "iter_notebooks()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_notebooks across pages. | Cloud"
sidebar_position: 222
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_notebooks()

Iterate all items from list_notebooks across pages.

## Request syntax\{#request-syntax}

```python
iter_notebooks(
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
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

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

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
