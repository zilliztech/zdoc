---
title: "list_pipelines() | Cloud"
slug: /cloud-sdk/services/pipelines/list_pipelines
sidebar_label: "list_pipelines()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List published Pipelines in a project and region, newest first (GET /v2/pipelines). | Cloud"
sidebar_position: 293
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_pipelines()

List published Pipelines in a project and region, newest first (GET /v2/pipelines).

## Request syntax\{#request-syntax}

```python
list_pipelines(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    after_id: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **notebook_id** (*str | None*) -
- **search** (*str | None*) -
- **after_id** (*str | None*) -
- **page** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_pipelines(...)` walks every page of this operation — see [`iter_pipelines()`](./iter_pipelines.md).

**RETURN TYPE:**

*Any*
