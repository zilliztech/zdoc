---
title: "create_pipeline() | Cloud"
slug: /cloud-sdk/services/pipelines/create_pipeline
sidebar_label: "create_pipeline()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Publish an offline Pipeline from a Notebook HISTORY version that has been saved (POST /v2/pipelines). | Cloud"
sidebar_position: 273
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# create_pipeline()

Publish an offline Pipeline from a Notebook HISTORY version that has been saved (POST /v2/pipelines).

## Request syntax\{#request-syntax}

```python
create_pipeline(
    project_id: str | None = None,
    region_id: str | None = None,
    notebook_id: str | None = None,
    notebook_version_id: str | None = None,
    name: str | None = None,
    description: str | None = None,
    run_as_principal_id: str | None = None,
    general_spec_id: str | None = None,
    default_params: Mapping[str, Any] | None = None,
    max_concurrent_runs: int | None = None,
    queue_enabled: bool | None = None,
    max_queue_size: int | None = None,
    run_timeout_minutes: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `POST /v2/pipelines`

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project where the Pipeline is created.
- **region_id** (*str | None*) -

    Cloud region identifier (for example, `aws-us-west-2`).
- **notebook_id** (*str | None*) -

    Identifier of the Notebook associated with the Pipeline.
- **notebook_version_id** (*str | None*) -

    Identifier of the immutable HISTORY Notebook version used for the Pipeline.
- **name** (*str | None*) -

    Name to assign to the new Pipeline.
- **description** (*str | None*) -

    Optional description to attach to the Pipeline.
- **run_as_principal_id** (*str | None*) -

    Principal ID under which Pipeline runs are executed.
- **general_spec_id** (*str | None*) -

    Identifier of the general compute spec used by the Pipeline.
- **default_params** (*Mapping[str, Any] | None*) -

    Runtime parameter values applied by default to Pipeline runs.
- **max_concurrent_runs** (*int | None*) -

    Maximum number of Pipeline runs that can execute concurrently.
- **queue_enabled** (*bool | None*) -

    Determines whether Pipeline runs are queued when the concurrency limit is reached.
- **max_queue_size** (*int | None*) -

    Maximum number of Pipeline runs that can wait in the queue.
- **run_timeout_minutes** (*int | None*) -

    Maximum execution time, in minutes, for Pipeline runs (1 to 1440).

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
    result = client.pipelines.create_pipeline(
        notebook_id="nb-xxxxxxxx",
        notebook_version_id="nbv-xxxxxxxx",
        name="my-pipeline",
        run_timeout_minutes=60,
    )
```
