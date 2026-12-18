---
title: "iter_pipelines() | Cloud"
slug: /cloud-sdk/services/pipelines/iter_pipelines
sidebar_label: "iter_pipelines()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_pipelines across pages. | Cloud"
sidebar_position: 289
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_pipelines()

Iterate all items from list_pipelines across pages.

## Request syntax\{#request-syntax}

```python
iter_pipelines(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **notebook_id** (*str | None*) -
- **search** (*str | None*) -
- **after_id** (*str | None*) -
- **page** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
