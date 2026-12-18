---
title: "stream_run() | Cloud"
slug: /cloud-sdk/services/pipelines/stream_run
sidebar_label: "stream_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream live Pipeline run state and cell output deltas over SSE. | Cloud"
sidebar_position: 301
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_run()

Stream live Pipeline run state and cell output deltas over SSE.

## Request syntax\{#request-syntax}

```python
stream_run(
    pipeline_id: str,
    run_id: str,
    after_seq: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = (10, 310),
) -> Iterator[dict[str, Any]]
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **run_id** (*str*) -

    **[REQUIRED]**
- **after_seq** (*int | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
