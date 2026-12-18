---
title: "get_spark_execution_logs() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_execution_logs
sidebar_label: "get_spark_execution_logs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read Spark Driver and Executor logs with current Notebook view permission (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history/logs). | Cloud"
sidebar_position: 213
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_execution_logs()

Read Spark Driver and Executor logs with current Notebook view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/logs).

## Request syntax\{#request-syntax}

```python
get_spark_execution_logs(
    notebook_id: str,
    execution_id: str,
    start: int,
    end: int,
    spark_application_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    keyword: str | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/logs`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **start** (*int*) -

    **[REQUIRED]**
- **end** (*int*) -

    **[REQUIRED]**
- **spark_application_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **keyword** (*str | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
