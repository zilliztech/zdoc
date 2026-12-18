---
title: "get_pipeline_metrics() | Cloud"
slug: /cloud-sdk/services/pipelines/get_pipeline_metrics
sidebar_label: "get_pipeline_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read aggregated execution metrics, latency percentiles, and CU usage for a Pipeline (GET /v2/pipelines/\\{pipelineId\\}/metrics). | Cloud"
sidebar_position: 279
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_pipeline_metrics()

Read aggregated execution metrics, latency percentiles, and CU usage for a Pipeline (GET /v2/pipelines/\{pipelineId\}/metrics).

## Request syntax\{#request-syntax}

```python
get_pipeline_metrics(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    window_hours: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/metrics`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **window_hours** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
