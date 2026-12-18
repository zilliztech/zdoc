---
title: "iter_clusters() | Cloud"
slug: /cloud-sdk/services/clusters/iter_clusters
sidebar_label: "iter_clusters()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_clusters across pages. | Cloud"
sidebar_position: 78
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_clusters()

Iterate all items from list_clusters across pages.

## Request syntax\{#request-syntax}

```python
iter_clusters(
    page_size: int | None = None,
    current_page: int | None = None,
    region_id: str | None = None,
    project_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **page_size** (*int | None*) -
- **current_page** (*int | None*) -
- **region_id** (*str | None*) -
- **project_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
