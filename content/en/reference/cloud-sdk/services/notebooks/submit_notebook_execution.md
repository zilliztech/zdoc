---
title: "submit_notebook_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/submit_notebook_execution
sidebar_label: "submit_notebook_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Notebook execution directly to QUEUED (POST /v2/notebooks/\\{notebookId\\}/executions). | Cloud"
sidebar_position: 263
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit_notebook_execution()

Submit a Notebook execution directly to QUEUED (POST /v2/notebooks/\{notebookId\}/executions).

## Request syntax\{#request-syntax}

```python
submit_notebook_execution(
    notebook_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    request_id: str | None = None,
    expected_edit_seq: int | None = None,
    cell_ids: list[str] | None = None,
    params: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/executions`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **request_id** (*str | None*) -
- **expected_edit_seq** (*int | None*) -
- **cell_ids** (*list[str] | None*) -
- **params** (*Mapping[str, Any] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
