---
title: "iter_project_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/iter_project_pipeline_runs
sidebar_label: "iter_project_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_project_pipeline_runs across pages. | Cloud"
sidebar_position: 290
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_project_pipeline_runs()

Iterate all items from list_project_pipeline_runs across pages.

## Request syntax\{#request-syntax}

```python
iter_project_pipeline_runs(
    project_id: str | None = None,
    region_id: str | None = None,
    pipeline_id: str | None = None,
    notebook_id: str | None = None,
    trigger_type: str | None = None,
    states: list[str] | None = None,
    search: str | None = None,
    include_interactive: bool | None = None,
    execution_mode: str | None = None,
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
- **pipeline_id** (*str | None*) -
- **notebook_id** (*str | None*) -
- **trigger_type** (*str | None*) -
- **states** (*list[str] | None*) -
- **search** (*str | None*) -
- **include_interactive** (*bool | None*) -
- **execution_mode** (*str | None*) -
- **after_id** (*str | None*) -
- **page** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
