---
title: "update_pipeline_schedule() | Cloud"
slug: /cloud-sdk/services/pipelines/update_pipeline_schedule
sidebar_label: "update_pipeline_schedule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a Cron schedule of a Pipeline (PATCH /v2/pipelines/\\{pipelineId\\}/schedules/\\{scheduleId\\}). | Cloud"
sidebar_position: 304
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_pipeline_schedule()

Update a Cron schedule of a Pipeline (PATCH /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}).

## Request syntax\{#request-syntax}

```python
update_pipeline_schedule(
    pipeline_id: str,
    schedule_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    quartz_cron_expression: str | None = None,
    timezone_id: str | None = None,
    paused: bool | None = None,
    params: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/pipelines/{pipelineId}/schedules/{scheduleId}`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **schedule_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **name** (*str | None*) -
- **quartz_cron_expression** (*str | None*) -
- **timezone_id** (*str | None*) -
- **paused** (*bool | None*) -
- **params** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
