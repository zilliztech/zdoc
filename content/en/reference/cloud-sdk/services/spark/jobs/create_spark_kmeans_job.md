---
title: "create_spark_kmeans_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_kmeans_job
sidebar_label: "create_spark_kmeans_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a Spark KMeans job with `POST /v2/projects/{projectId}/jobs/kmeans`. | Cloud"
sidebar_position: 455
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_kmeans_job()

Create a Spark KMeans job with `POST /v2/projects/{projectId}/jobs/kmeans`.

## Request syntax\{#request-syntax}

```python
create_spark_kmeans_job(
    project_id: str,
    metric: str,
    num_clusters: int,
    idempotency_key: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    input: Mapping[str, Any] | None = None,
    output: Mapping[str, Any] | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    primary_key_field: str | None = None,
    vector_field: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/kmeans`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier for the Zilliz Cloud project.
- **metric** (*str*) -

    **[REQUIRED]**

    Distance metric used for the job, either `L2` or `COSINE`.
- **num_clusters** (*int*) -

    **[REQUIRED]**

    Number of clusters for the KMeans job.
- **idempotency_key** (*str | None*) -

    Key that makes the request idempotent.
- **description** (*str | None*) -

    Optional description for the resource.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **input** (*Mapping[str, Any] | None*) -

    Reference to the input data resource used by the job.
- **output** (*Mapping[str, Any] | None*) -

    Reference to the output data resource for the job.
- **resource_size** (*str | None*) -

    Resource size setting for the job.
- **timeout_seconds** (*int | None*) -

    Timeout for the job, in seconds.
- **primary_key_field** (*str | None*) -

    Name of the primary key field.
- **vector_field** (*str | None*) -

    Name of the vector field for the job.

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
    result = client.spark.jobs.create_spark_kmeans_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        metric="L2",
        num_clusters=8,
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/kmeans/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        primary_key_field="id",
        vector_field="vector",
    )
```
