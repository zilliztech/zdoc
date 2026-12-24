---
title: "create_spark_jar_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_spark_jar_job
sidebar_label: "create_spark_jar_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a Spark JAR job with `POST /v2/projects/{projectId}/jobs/jar`. | Cloud"
sidebar_position: 454
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_spark_jar_job()

Create a Spark JAR job with `POST /v2/projects/{projectId}/jobs/jar`.

## Request syntax\{#request-syntax}

```python
create_spark_jar_job(
    project_id: str,
    idempotency_key: str | None = None,
    description: str | None = None,
    region_id: str | None = None,
    input: Mapping[str, Any] | None = None,
    output: Mapping[str, Any] | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    artifact: Mapping[str, Any] | None = None,
    main_class: str | None = None,
    arguments: list[str] | None = None,
    job_parameters: Mapping[str, Any] | None = None,
    spark_conf: Mapping[str, Any] | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/jar`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Identifier for the Zilliz Cloud project.
- **idempotency_key** (*str | None*) -

    Key used to make the request idempotent.
- **description** (*str | None*) -

    Optional descriptive text for the resource.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.
- **input** (*Mapping[str, Any] | None*) -

    Reference to the job's input data resource.
- **output** (*Mapping[str, Any] | None*) -

    Reference to the job's output data resource.
- **resource_size** (*str | None*) -

    Resource size assigned to the job.
- **timeout_seconds** (*int | None*) -

    Timeout for the job, in seconds.
- **artifact** (*Mapping[str, Any] | None*) -

    Spark job artifact, provided either as a `volume://` URI or as a mapping that gives the artifact location.
- **main_class** (*str | None*) -

    Main class specified for the Spark JAR.
- **arguments** (*list[str] | None*) -

    Command-line arguments supplied to the job or script.
- **job_parameters** (*Mapping[str, Any] | None*) -

    A mapping of template names to the values substituted into the JAR job arguments.
- **spark_conf** (*Mapping[str, Any] | None*) -

    Spark configuration overrides allowed for the job.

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
    result = client.spark.jobs.create_spark_jar_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/jar/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        artifact={"volumeName": "incoming", "path": "jobs/example.jar"},
        main_class="com.example.MySparkJob",
        arguments=["--date", "2026-01-01"],
    )
```
