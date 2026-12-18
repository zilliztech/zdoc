---
title: "get_pipeline_run_logs() | Cloud"
slug: /cloud-sdk/services/pipelines/get_pipeline_run_logs
sidebar_label: "get_pipeline_run_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read captured output logs for a Pipeline run (GET /v2/pipelines/\\{pipelineId\\}/runs/\\{runId\\}/logs). | Cloud"
sidebar_position: 283
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_pipeline_run_logs()

Read captured output logs for a Pipeline run (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/logs).

## Request syntax\{#request-syntax}

```python
get_pipeline_run_logs(
    pipeline_id: str,
    run_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/logs`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **run_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **keyword** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
