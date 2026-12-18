---
title: "cancel_notebook_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/cancel_notebook_execution
sidebar_label: "cancel_notebook_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Cancel a Notebook execution (POST /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/cancel). | Cloud"
sidebar_position: 176
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# cancel_notebook_execution()

Cancel a Notebook execution (POST /v2/notebooks/\{notebookId\}/executions/\{executionId\}/cancel).

## Request syntax\{#request-syntax}

```python
cancel_notebook_execution(
    notebook_id: str,
    execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/notebooks/{notebookId}/executions/{executionId}/cancel`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
