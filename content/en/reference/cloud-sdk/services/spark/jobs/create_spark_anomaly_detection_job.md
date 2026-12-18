---
title: "create_spark_anomaly_detection_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_anomaly_detection_job
sidebar_label: "create_spark_anomaly_detection_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Spark Anomaly Detection Job (POST /v2/projects/\\{projectId\\}/jobs/anomaly-detection). | Cloud"
sidebar_position: 451
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_anomaly_detection_job()

Create Spark Anomaly Detection Job (POST /v2/projects/\{projectId\}/jobs/anomaly-detection).

## Request syntax\{#request-syntax}

```python
create_spark_anomaly_detection_job(
    project_id: str,
    idempotency_key: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    input: Mapping[str, Any] | None = None,
    output: Mapping[str, Any] | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    primary_key_field: str | None = None,
    vector_field: str | None = None,
    output_with_features: bool | None = None,
    top_k: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/anomaly-detection`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**
- **idempotency_key** (*str | None*) -
- **description** (*str | None*) -
- **region_id** (*str | None*) -
- **input** (*Mapping[str, Any] | None*) -
- **output** (*Mapping[str, Any] | None*) -
- **resource_size** (*str | None*) -
- **timeout_seconds** (*int | None*) -
- **primary_key_field** (*str | None*) -
- **vector_field** (*str | None*) -
- **output_with_features** (*bool | None*) -
- **top_k** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
