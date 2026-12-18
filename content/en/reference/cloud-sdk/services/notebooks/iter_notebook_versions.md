---
title: "iter_notebook_versions() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_notebook_versions
sidebar_label: "iter_notebook_versions()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_notebook_versions across pages. | Cloud"
sidebar_position: 221
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_notebook_versions()

Iterate all items from list_notebook_versions across pages.

## Request syntax\{#request-syntax}

```python
iter_notebook_versions(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    before_version_no: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **before_version_no** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
