---
title: "create_spark_vector_deduplicate_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_vector_deduplicate_job
sidebar_label: "create_spark_vector_deduplicate_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create Spark Vector Deduplicate Job (POST /v2/projects/\\{projectId\\}/jobs/dedup/vector). | Cloud"
sidebar_position: 458
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_vector_deduplicate_job()

Create Spark Vector Deduplicate Job (POST /v2/projects/\{projectId\}/jobs/dedup/vector).

## Request syntax\{#request-syntax}

```python
create_spark_vector_deduplicate_job(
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
    keep_by: str | None = None,
    metric: str | None = None,
    similarity_threshold: float | None = None,
    output_mode: str | None = None,
    target_dedup_rate: float | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/dedup/vector`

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
- **keep_by** (*str | None*) -
- **metric** (*str | None*) -
- **similarity_threshold** (*float | None*) -
- **output_mode** (*str | None*) -
- **target_dedup_rate** (*float | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
