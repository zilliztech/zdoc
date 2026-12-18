---
title: "trigger_pipeline_run() | Cloud"
slug: /cloud-sdk/services/pipelines/trigger_pipeline_run
sidebar_label: "trigger_pipeline_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Trigger an on-demand offline run of a Pipeline (POST /v2/pipelines/\\{pipelineId\\}/runs). | Cloud"
sidebar_position: 302
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# trigger_pipeline_run()

Trigger an on-demand offline run of a Pipeline (POST /v2/pipelines/\{pipelineId\}/runs).

## Request syntax\{#request-syntax}

```python
trigger_pipeline_run(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    idempotency_key: str | None = None,
    params: Mapping[str, Any] | None = None,
    general_spec_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines/{pipelineId}/runs`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **idempotency_key** (*str | None*) -
- **params** (*Mapping[str, Any] | None*) -
- **general_spec_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
