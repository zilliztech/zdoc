---
title: "list_project_pipeline_schedules() | Cloud"
slug: /cloud-sdk/services/pipelines/list_project_pipeline_schedules
sidebar_label: "list_project_pipeline_schedules()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Pipeline schedules across a project and region, newest first (GET /v2/pipelines/schedules). | Cloud"
sidebar_position: 295
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_project_pipeline_schedules()

List Pipeline schedules across a project and region, newest first (GET /v2/pipelines/schedules).

## Request syntax\{#request-syntax}

```python
list_project_pipeline_schedules(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    status: str | None = None,
    page: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/schedules`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **pipeline_id** (*str | None*) -
- **notebook_id** (*str | None*) -
- **search** (*str | None*) -
- **status** (*str | None*) -
- **page** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
