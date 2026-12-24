---
title: "stream_execution() | Cloud"
slug: /cloud-sdk/services/notebooks/stream_execution
sidebar_label: "stream_execution()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Open an SSE stream that delivers live execution state and cell output deltas. | Cloud"
sidebar_position: 261
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# stream_execution()

Open an SSE stream that delivers live execution state and cell output deltas.

## Request syntax\{#request-syntax}

```python
stream_execution(
    notebook_id: str,
    execution_id: str,
    after_seq: int | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = (10, 310),
) -> Iterator[dict[str, Any]]
```

**RESTFUL API:** RESTful API operation: `GET /v2/notebooks/{notebookId}/executions/{executionId}/stream`

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook whose execution is streamed.
- **execution_id** (*str*) -

    **[REQUIRED]**

    Execution identifier for the Notebook or Pipeline.
- **after_seq** (*int | None*) -

    Sequence number from which to resume the SSE stream.
- **project_id** (*str | None*) -

    Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.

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

*Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    for item in client.notebooks.stream_execution(
        notebook_id="nb-xxxxxxxx",
        execution_id="nbe-xxxxxxxx",
    ):
        print(item)
```
