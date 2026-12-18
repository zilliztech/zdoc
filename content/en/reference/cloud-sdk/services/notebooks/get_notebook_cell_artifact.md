---
title: "get_notebook_cell_artifact() | Cloud"
slug: /cloud-sdk/services/notebooks/get_notebook_cell_artifact
sidebar_label: "get_notebook_cell_artifact()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream a binary artifact emitted by a Notebook execution cell (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/cells/\\{cellId\\}/artifacts/\\{artifactId\\}). | Cloud"
sidebar_position: 194
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_notebook_cell_artifact()

Stream a binary artifact emitted by a Notebook execution cell (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cells/\{cellId\}/artifacts/\{artifactId\}).

## Request syntax\{#request-syntax}

```python
get_notebook_cell_artifact(
    notebook_id: str,
    execution_id: str,
    cell_id: str,
    artifact_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    byte_start: int | None = None,
    byte_end: int | None = None,
    if_none_match: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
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
- **byte_start** (*int | None*) -
- **byte_end** (*int | None*) -
- **if_none_match** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
