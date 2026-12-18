---
title: "list_spark_application_history() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_application_history
sidebar_label: "list_spark_application_history()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read paginated Spark Jobs, Stages, or Tasks for a Spark application (GET /v2/spark/applications/\\{applicationId\\}/spark-history). | Cloud"
sidebar_position: 243
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_application_history()

Read paginated Spark Jobs, Stages, or Tasks for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history).

## Request syntax\{#request-syntax}

```python
list_spark_application_history(
    application_id: str,
    kind: str,
    project_id: str | None = None,
    region_id: str | None = None,
    job_id: int | None = None,
    stage_id: int | None = None,
    stage_attempt: int | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**
- **kind** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **job_id** (*int | None*) -
- **stage_id** (*int | None*) -
- **stage_attempt** (*int | None*) -
- **after_id** (*int | None*) -
- **limit** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, cursor=`nextAfterId`

**RETURN TYPE:**

*Any*
