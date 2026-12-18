---
title: "update_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/update_pipeline
sidebar_label: "update_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Update a published Pipeline (PATCH /v2/pipelines/\\{pipelineId\\}). | Cloud"
sidebar_position: 303
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# update_pipeline()

Update a published Pipeline (PATCH /v2/pipelines/\{pipelineId\}).

## Request syntax\{#request-syntax}

```python
update_pipeline(
    pipeline_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    notebook_version_id: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
    clear_general_spec: bool | None = None,
    default_params: Mapping[str, Any] | None = None,
    max_concurrent_runs: int | None = None,
    queue_enabled: bool | None = None,
    max_queue_size: int | None = None,
    run_timeout_minutes: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `PATCH /v2/pipelines/{pipelineId}`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **name** (*str | None*) -
- **description** (*str | None*) -
- **notebook_version_id** (*str | None*) -
- **run_as_principal_id** (*str | None*) -
- **general_spec_id** (*str | None*) -
- **clear_general_spec** (*bool | None*) -
- **default_params** (*Mapping[str, Any] | None*) -
- **max_concurrent_runs** (*int | None*) -
- **queue_enabled** (*bool | None*) -
- **max_queue_size** (*int | None*) -
- **run_timeout_minutes** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
