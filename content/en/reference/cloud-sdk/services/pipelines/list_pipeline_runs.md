---
title: "list_pipeline_runs() | Cloud"
slug: /cloud-sdk/services/pipelines/list_pipeline_runs
sidebar_label: "list_pipeline_runs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List runs of a Pipeline, newest first (GET /v2/pipelines/\\{pipelineId\\}/runs). | Cloud"
sidebar_position: 291
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_pipeline_runs()

List runs of a Pipeline, newest first (GET /v2/pipelines/\{pipelineId\}/runs).

## Request syntax\{#request-syntax}

```python
list_pipeline_runs(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **after_id** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_pipeline_runs(...)` walks every page of this operation — see [`iter_pipeline_runs()`](./iter_pipeline_runs.md).

**RETURN TYPE:**

*Any*
