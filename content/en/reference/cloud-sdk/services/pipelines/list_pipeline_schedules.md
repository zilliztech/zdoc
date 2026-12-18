---
title: "list_pipeline_schedules() | Cloud"
slug: /cloud-sdk/services/pipelines/list_pipeline_schedules
sidebar_label: "list_pipeline_schedules()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List all Cron schedules of a Pipeline (GET /v2/pipelines/\\{pipelineId\\}/schedules). | Cloud"
sidebar_position: 292
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_pipeline_schedules()

List all Cron schedules of a Pipeline (GET /v2/pipelines/\{pipelineId\}/schedules).

## Request syntax\{#request-syntax}

```python
list_pipeline_schedules(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/schedules`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
