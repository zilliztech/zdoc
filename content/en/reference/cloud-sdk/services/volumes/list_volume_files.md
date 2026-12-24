---
title: "list_volume_files() | Cloud"
slug: /cloud-sdk/services/volumes/list_volume_files
sidebar_label: "list_volume_files()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List files in a volume, optionally filtered by a path prefix (GET /v2/volumes/\\{VOLUME_NAME\\}/files). | Cloud"
sidebar_position: 488
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_volume_files()

List files in a volume, optionally filtered by a path prefix (GET /v2/volumes/\{VOLUME_NAME\}/files).

## Request syntax\{#request-syntax}

```python
list_volume_files(
    volume_name: str,
    prefix: str | None = None,
    continuation_token: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/volumes/{VOLUME_NAME}/files`

**PARAMETERS:**

- **volume_name** (*str*) -

    **[REQUIRED]**

    Name of the volume whose files are listed.
- **prefix** (*str | None*) -

    Relative path to a file or directory prefix within the volume.
- **continuation_token** (*str | None*) -

    Continuation token from a previous response that was truncated.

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
    result = client.volumes.list_volume_files(volume_name="incoming")
```
