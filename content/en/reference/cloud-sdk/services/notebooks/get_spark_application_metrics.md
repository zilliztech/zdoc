---
title: "get_spark_application_metrics() | Cloud"
slug: /cloud-sdk/services/notebooks/get_spark_application_metrics
sidebar_label: "get_spark_application_metrics()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Read per-pod Spark CPU cores or working-set memory bytes for a Spark application (GET /v2/spark/applications/\\{applicationId\\}/spark-history/metrics). | Cloud"
sidebar_position: 210
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_spark_application_metrics()

Read per-pod Spark CPU cores or working-set memory bytes for a Spark application (GET /v2/spark/applications/\{applicationId\}/spark-history/metrics).

## Request syntax\{#request-syntax}

```python
get_spark_application_metrics(
    application_id: str,
    start: int,
    end: int,
    metric: str,
    project_id: str | None = None,
    region_id: str | None = None,
    step_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications/{applicationId}/spark-history/metrics`

**PARAMETERS:**

- **application_id** (*str*) -

    **[REQUIRED]**
- **start** (*int*) -

    **[REQUIRED]**
- **end** (*int*) -

    **[REQUIRED]**
- **metric** (*str*) -

    **[REQUIRED]**
- **project_id** (*str | None*) -
- **region_id** (*str | None*) -
- **step_seconds** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
