---
title: "get_spark_history_details() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_history_details
sidebar_label: "get_spark_history_details()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read Spark execution details using current Notebook result-view permission (GET /v2/notebooks/\\{notebookId\\}/executions/\\{executionId\\}/spark-history/details). | Cloud"
sidebar_position: 216
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_history_details()

Read Spark execution details using current Notebook result-view permission (GET /v2/notebooks/\{notebookId\}/executions/\{executionId\}/spark-history/details).

## Request syntax\{#request-syntax}

```python
get_spark_history_details(
    notebook_id: str,
    execution_id: str,
    kind: str,
    cell_execution_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    object_key: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/spark-history/details`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**
- **execution_id** (*str*) -

    **[REQUIRED]**
- **kind** (*str*) -

    **[REQUIRED]**
- **cell_execution_id** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **object_key** (*str | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`details`, cursor=`nextAfterId`

**ITERATION:** `iter_spark_history_details(...)` walks every page of this operation — see [`iter_spark_history_details()`](./iter_spark_history_details.md).

**RETURN TYPE:**

*Any*
