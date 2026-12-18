---
title: "stream_pipeline_run() | Cloud"
slug: /cloud-sdk/services/pipelines/stream_pipeline_run
sidebar_label: "stream_pipeline_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream live cell output deltas and state transitions of a Pipeline run over Server-Sent Events (GET /v2/pipelines/\\{pipelineId\\}/runs/\\{runId\\}/stream). | Cloud"
sidebar_position: 300
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_pipeline_run()

Stream live cell output deltas and state transitions of a Pipeline run over Server-Sent Events (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/stream).

## Request syntax\{#request-syntax}

```python
stream_pipeline_run(
    pipeline_id: str,
    run_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_seq: int | None = None,
    last_event_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **run_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **after_seq** (*int | None*) -
- **last_event_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
