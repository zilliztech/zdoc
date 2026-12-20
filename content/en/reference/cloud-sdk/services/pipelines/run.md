---
title: "run() | Cloud"
slug: /cloud-sdk/services/pipelines/run
sidebar_label: "run()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Trigger an on-demand offline run of a Pipeline and optionally wait until completion. | Cloud"
sidebar_position: 299
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# run()

Trigger an on-demand offline run of a Pipeline and optionally wait until completion.

## Request syntax\{#request-syntax}

```python
run(
    pipeline_id: str,
    params: Mapping[str, str] | None = None,
    idempotency_key: str | None = None,
    general_spec_id: str | None = None,
    wait: bool = False,
    poll_interval: float = 2,
    timeout: float | None = 600,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    request_timeout: float | tuple[float, float] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **pipeline_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Pipeline.
- **params** (*Mapping[str, str] | None*) -

    Runtime parameters passed to the execution (string keys and values).
- **idempotency_key** (*str | None*) -

    Idempotency key for the request.
- **general_spec_id** (*str | None*) -

    General compute spec ID for the Pipeline.
- **wait** (*bool*) -

    Wait for the operation to reach a terminal state.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **request_timeout** (*float | tuple[float, float] | None*) -

    Per-request HTTP timeout in seconds; `None` uses the client default.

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.pipelines.run(
        pipeline_id="pl-xxxxxxxx",
        params={"env": "prod"},
        wait=True,
        poll_interval=2.0,
        timeout=600.0,
    )
```
