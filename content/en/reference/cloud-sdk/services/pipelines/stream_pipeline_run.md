---
title: "stream_pipeline_run() | Cloud"
slug: /cloud-sdk/services/pipelines/stream_pipeline_run
sidebar_label: "stream_pipeline_run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Stream live cell output deltas and state transitions for a Pipeline run using Server-Sent Events (GET /v2/pipelines/\\{pipelineId\\}/runs/\\{runId\\}/stream). | Cloud"
sidebar_position: 300
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_pipeline_run()

Stream live cell output deltas and state transitions for a Pipeline run using Server-Sent Events (GET /v2/pipelines/\{pipelineId\}/runs/\{runId\}/stream).

## Request syntax\{#request-syntax}

```python
stream_pipeline_run(
    pipeline_id: str,
    run_id: str,
    project_id: str | None = None,
    region_id: str | None = None,
    after_seq: int | None = None,
    last_event_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/pipelines/{pipelineId}/runs/{runId}/stream`

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    Pipeline identifier associated with the run being streamed.
- **run_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Pipeline run whose live cell output is streamed.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project used for this stream.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.
- **after_seq** (*int | None*) -

    Sequence number after which to resume the SSE stream.
- **last_event_id** (*str | None*) -

    Event ID after which to resume the SSE stream.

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
    for event in client.pipelines.stream_pipeline_run(
        pipeline_id="pl-xxxxxxxx",
        run_id="run-xxxxxxxx",
    ):
        print(event)
```
