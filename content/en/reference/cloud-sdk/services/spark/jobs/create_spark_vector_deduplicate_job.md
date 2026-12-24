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
description: "Creates a Spark vector deduplication job via a `POST` request to `/v2/projects/{projectId}/jobs/dedup/vector`. | Cloud"
sidebar_position: 458
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_vector_deduplicate_job()

Creates a Spark vector deduplication job via a `POST` request to `/v2/projects/{projectId}/jobs/dedup/vector`.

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

    Identifier of the Zilliz Cloud project in which to create the job.
- **idempotency_key** (*str | None*) -

    Key used to make the request idempotent.
- **description** (*str | None*) -

    An optional description to associate with the resource.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **input** (*Mapping[str, Any] | None*) -

    Reference to the job's input data resource.
- **output** (*Mapping[str, Any] | None*) -

    Reference to the job's output data resource.
- **resource_size** (*str | None*) -

    Resource size allocated to the job.
- **timeout_seconds** (*int | None*) -

    Timeout value for the job, in seconds.
- **primary_key_field** (*str | None*) -

    Name of the primary key field used by the deduplication job.
- **vector_field** (*str | None*) -

    Name of the vector field to deduplicate.
- **keep_by** (*str | None*) -

    Determines which duplicate record is retained, expressed as `<column>:min` or `<column>:max`.
- **metric** (*str | None*) -

    The distance metric to apply, specified as `L2` or `COSINE`.
- **similarity_threshold** (*float | None*) -

    Similarity threshold applied during vector deduplication.
- **output_mode** (*str | None*) -

    Output mode for vector deduplication, either `map` or `deduped_rows`.
- **target_dedup_rate** (*float | None*) -

    Target deduplication rate for the vector deduplication job.

**TRANSPORT PARAMETERS:**

Transport keyword arguments are omitted from the parameter list above; the method signature shows which ones the method accepts.

- **extra_query** (*Mapping[str, Any] | None*) -

    Additional query-string parameters merged into the request query. For region-plane operations, values that conflict with the client's `project_id` or `region_id` raise `ContextMismatchError`.
- **extra_body** (*Mapping[str, Any] | None*) -

    Additional JSON body fields merged into the request body on operations that send a body.
- **extra_headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers merged into the request headers.
- **return_raw** (*bool*) -

    Return the full response envelope (`code` and `data`) instead of the unwrapped `data` payload. Not accepted by `iter_*` helpers.
- **timeout** (*float | tuple[float, float] | None*) -

    Request timeout in seconds (`(connect, read)` tuple or a single value); on connect helpers it is passed to the underlying client. `None` uses the client default (`(10.0, 60.0)` for HTTP; SSE requests default to `(10.0, 310.0)`). On polling helpers that also accept `poll_interval`, `timeout` bounds the overall wait and `request_timeout` bounds each HTTP request.
- **max_pages** (*int*) -

    Maximum number of pages walked by `iter_*` helpers.
- **poll_interval** (*float*) -

    Delay in seconds between status polls on helpers that wait for a terminal state.
- **stream** (*bool*) -

    Request a streaming response on streaming methods.

HTTP `GET` requests are retried up to 3 attempts with exponential backoff (`0.5s`, `1.0s`) on timeouts, connection errors, and HTTP `500`/`502`/`503`/`504`; other methods are not retried automatically.

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.jobs.create_spark_vector_deduplicate_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/dedup-vector/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        primary_key_field="id",
        vector_field="vector",
        keep_by="createdAt:max",
        metric="COSINE",
        similarity_threshold=0.9,
    )
```
