---
title: "get_model_usage() | Cloud"
slug: /cloud-sdk/services/models/gateway/get_model_usage
sidebar_label: "get_model_usage()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve aggregated model gateway token and request usage for a project and region using `GET /v2/models/usage`. | Cloud"
sidebar_position: 411
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_model_usage()

Retrieve aggregated model gateway token and request usage for a project and region using `GET /v2/models/usage`.

## Request syntax\{#request-syntax}

```python
get_model_usage(
    project_id: str | None = None,
    region_id: str | None = None,
    range: str | None = None,
    start_time: str | None = None,
    end_time: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/models/usage`

**PARAMETERS:**

- **project_id** (*str | None*) -

    ID of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Cloud region identifier, such as `aws-us-west-2`.
- **range** (*str | None*) -

    Relative time window for usage aggregation: `24h`, `7d`, or `30d`.
- **start_time** (*str | None*) -

    Start of the time window as an ISO 8601 UTC timestamp.
- **end_time** (*str | None*) -

    End of the time window as an ISO 8601 UTC timestamp.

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
    result = client.models.gateway.get_model_usage(range="7d")
```
