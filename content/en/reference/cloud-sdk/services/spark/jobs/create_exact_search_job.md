---
title: "create_exact_search_job() | Cloud"
slug: /cloud-sdk/services/spark/jobs/create_exact_search_job
sidebar_label: "create_exact_search_job()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create an exact search job with `POST /v2/projects/{projectId}/jobs/exactSearch`. | Cloud"
sidebar_position: 450
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_exact_search_job()

Create an exact search job with `POST /v2/projects/{projectId}/jobs/exactSearch`.

## Request syntax\{#request-syntax}

```python
create_exact_search_job(
    project_id: str,
    region_id: str,
    input: Mapping[str, Any],
    output: Mapping[str, Any],
    query: Mapping[str, Any],
    idempotency_key: str | None = None,
    description: str | None = None,
    resource_size: str | None = None,
    timeout_seconds: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `POST /v2/projects/{projectId}/jobs/exactSearch`

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    The Zilliz Cloud project identifier.
- **region_id** (*str*) -

    **[REQUIRED]**

    Cloud region identifier, such as `aws-us-west-2`.
- **input** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Reference to the job's input data resource.
- **output** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Reference to the job's output data resource.
- **query** (*Mapping[str, Any]*) -

    **[REQUIRED]**

    Volume query dataset and its exact-search parameters.
- **idempotency_key** (*str | None*) -

    Idempotency key associated with the request.
- **description** (*str | None*) -

    Optional text describing the resource.
- **resource_size** (*str | None*) -

    Resource size configured for the job.
- **timeout_seconds** (*int | None*) -

    Timeout for the job, expressed in seconds.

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
    result = client.spark.jobs.create_exact_search_job(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        region_id="aws-us-west-2",
        input={"type": "volume", "volumeName": "incoming", "paths": ["datasets/base/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector"},
        output={"type": "volume", "volumeName": "incoming", "path": "results/v1/", "format": "parquet", "writeMode": "ERROR_IF_EXISTS"},
        query={"volumeName": "incoming", "paths": ["queries/"], "format": "parquet", "primaryKeyField": "id", "vectorField": "vector", "metric": "COSINE", "topK": 10},
    )
```
