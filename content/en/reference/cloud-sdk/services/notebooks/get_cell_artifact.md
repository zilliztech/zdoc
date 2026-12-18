---
title: "get_cell_artifact() | Cloud"
slug: /cloud-sdk/services/notebooks/get_cell_artifact
sidebar_label: "get_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download a binary output artifact (such as a rendered PNG plot) for a cell execution. | Cloud"
sidebar_position: 188
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_cell_artifact()

Download a binary output artifact (such as a rendered PNG plot) for a cell execution.

## Request syntax\{#request-syntax}

```python
get_cell_artifact(
    notebook_id: str,
    execution_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> bytes
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/cells/{cellId}/artifacts/{artifactId}`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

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
