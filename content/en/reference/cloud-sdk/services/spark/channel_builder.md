---
title: "channel_builder() | Cloud"
slug: /cloud-sdk/services/spark/channel_builder
sidebar_label: "channel_builder()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Create a Spark Connect ChannelBuilder that uses dynamic credentials from CoreClient. | Cloud"
sidebar_position: 441
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# channel_builder()

Create a Spark Connect ChannelBuilder that uses dynamic credentials from CoreClient.

## Request syntax\{#request-syntax}

```python
channel_builder(
    target: str | None = None,
    insecure: bool | None = None,
    channel_options: Sequence[tuple[str, Any]] | None = None,
    root_certificates: bytes | None = None,
    user_id: str | None = None,
    session_id: str | None = None,
    params: Mapping[str, str] | None = None,
) -> _ChannelBuilderBase
```

**PARAMETERS:**

- **target** (*str | None*) -

    Explicitly specified gRPC target endpoint for the channel.
- **insecure** (*bool | None*) -

    Open the gRPC channel in insecure plaintext mode.
- **channel_options** (*Sequence[tuple[str, Any]] | None*) -

    Extra gRPC channel options expressed as `(name, value)` pairs.
- **root_certificates** (*bytes | None*) -

    PEM-encoded root certificates used for TLS verification.
- **user_id** (*str | None*) -

    User ID of the organization member.
- **session_id** (*str | None*) -

    Identifier for the Spark Connect session.
- **params** (*Mapping[str, str] | None*) -

    Additional parameters applied to the Spark Connect channel.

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

*_ChannelBuilderBase*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.spark.channel_builder()
```
