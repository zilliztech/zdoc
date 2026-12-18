---
title: "get_run_cell_artifact() | Cloud"
slug: /cloud-sdk/services/pipelines/get_run_cell_artifact
sidebar_label: "get_run_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download a binary output artifact for one cell in a Pipeline run. | Cloud"
sidebar_position: 286
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_run_cell_artifact()

Download a binary output artifact for one cell in a Pipeline run.

## Request syntax\{#request-syntax}

```python
get_run_cell_artifact(
    pipeline_id: str,
    run_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> bytes
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/cells/{cellId}/artifacts/{artifactId}`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**
- **run_id** (*str*) -

    **[REQUIRED]**
- **cell_id** (*str*) -

    **[REQUIRED]**
- **artifact_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*bytes*
