---
title: "get_spark_application_stage_summary() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_stage_summary
sidebar_label: "get_spark_application_stage_summary()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read task 5-point quantile distribution and executor metrics for a Spark stage attempt (GET /v2/spark/applications/\\{applicationId\\}/spark-history/stages/\\{stageId\\}/attempts/\\{stageAttempt\\}/summary). | Cloud"
sidebar_position: 212
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_stage_summary()

Read task 5-point quantile distribution and executor metrics for a Spark stage attempt (GET /v2/spark/applications/\{applicationId\}/spark-history/stages/\{stageId\}/attempts/\{stageAttempt\}/summary).

## Request syntax\{#request-syntax}

```python
get_spark_application_stage_summary(
    application_id: str,
    stage_id: int,
    stage_attempt: int,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/stages/{stageId}/attempts/{stageAttempt}/summary`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**
- **stage_id** (*int*) -

    **[REQUIRED]**
- **stage_attempt** (*int*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
