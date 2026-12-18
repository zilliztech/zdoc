---
title: "get_pipeline_schedule_summary() | Cloud"
slug: /cloud-sdk/services/pipelines/get_pipeline_schedule_summary
sidebar_label: "get_pipeline_schedule_summary()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read health summary, recent runs matrix, staleness, and CU projection for a Pipeline Schedule (GET /v2/pipelines/\\{pipelineId\\}/schedules/\\{scheduleId\\}/summary). | Cloud"
sidebar_position: 284
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_pipeline_schedule_summary()

Read health summary, recent runs matrix, staleness, and CU projection for a Pipeline Schedule (GET /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}/summary).

## Request syntax\{#request-syntax}

```python
get_pipeline_schedule_summary(
    pipeline_id: str,
    schedule_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/schedules/{scheduleId}/summary`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **schedule_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
