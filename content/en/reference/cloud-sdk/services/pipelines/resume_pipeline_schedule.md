---
title: "resume_pipeline_schedule() | Cloud"
slug: /cloud-sdk/services/pipelines/resume_pipeline_schedule
sidebar_label: "resume_pipeline_schedule()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Resume a Cron schedule of a Pipeline (POST /v2/pipelines/\\{pipelineId\\}/schedules/\\{scheduleId\\}/resume). | Cloud"
sidebar_position: 298
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# resume_pipeline_schedule()

Resume a Cron schedule of a Pipeline (POST /v2/pipelines/\{pipelineId\}/schedules/\{scheduleId\}/resume).

## Request syntax\{#request-syntax}

```python
resume_pipeline_schedule(
    pipeline_id: str,
    schedule_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines/{pipelineId}/schedules/{scheduleId}/resume`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **schedule_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
