---
title: "get_spark_history_overview() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_history_overview
sidebar_label: "get_spark_history_overview()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read Spark application summary, executors, and environment in one request (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history/overview). | Cloud"
sidebar_position: 217
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_history_overview()

Read Spark application summary, executors, and environment in one request (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/overview).

## Request syntax\{#request-syntax}

```python
get_spark_history_overview(
    notebook_id: str,
    execution_id: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/overview`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **cell_execution_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
