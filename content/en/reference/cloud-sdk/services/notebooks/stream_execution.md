---
title: "stream_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/stream_execution
sidebar_label: "stream_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream live execution state and cell output deltas over SSE. | Cloud"
sidebar_position: 261
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_execution()

Stream live execution state and cell output deltas over SSE.

## Request syntax\{#request-syntax}

```python
stream_execution(
    notebook_id: str,
    execution_id: str,
    after_seq: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = (10, 310),
) -> Iterator[dict[str, Any]]
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **after_seq** (*int | None*) -
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
