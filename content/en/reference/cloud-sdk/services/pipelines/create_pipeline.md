---
title: "create_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/create_pipeline
sidebar_label: "create_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Publish an offline Pipeline from a saved HISTORY Notebook version (POST /v2/pipelines). | Cloud"
sidebar_position: 273
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_pipeline()

Publish an offline Pipeline from a saved HISTORY Notebook version (POST /v2/pipelines).

## Request syntax\{#request-syntax}

```python
create_pipeline(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    notebook_version_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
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

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines`

**PARAMETERS:**

- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **notebook_id** (*str | None*) -
- **notebook_version_id** (*str | None*) -
- **name** (*str | None*) -
- **description** (*str | None*) -
- **run_as_principal_id** (*str | None*) -
- **general_spec_id** (*str | None*) -
- **default_params** (*Mapping[str, Any] | None*) -
- **max_concurrent_runs** (*int | None*) -
- **queue_enabled** (*bool | None*) -
- **max_queue_size** (*int | None*) -
- **run_timeout_minutes** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
