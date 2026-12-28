---
title: "upload_attachment() | Cloud"
slug: /cloud-sdk/services/support/upload_attachment
sidebar_label: "upload_attachment()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Upload a single attachment (up to 50 MiB) to an existing ticket via the 3-step direct upload flow. | Cloud"
sidebar_position: 511
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# upload_attachment()

Upload a single attachment (up to 50 MiB) to an existing ticket via the 3-step direct upload flow.

## Request syntax\{#request-syntax}

```python
upload_attachment(
    ticket_id: str,
    file_path_or_bytes: str | os.PathLike[str] | bytes | bytearray | memoryview,
    filename: str | None = None,
    content_type: str | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> SupportAttachmentResult
```

**PARAMETERS:**

- **ticket_id** (*str*) -

    **[REQUIRED]**

    ID of the existing ticket to attach the file to.
- **file_path_or_bytes** (*str | os.PathLike[str] | bytes | bytearray | memoryview*) -

    **[REQUIRED]**

    File path or raw bytes of the attachment to upload (up to 50 MiB).
- **filename** (*str | None*) -

    File name recorded on the ticket; defaults to `None`.
- **content_type** (*str | None*) -

    MIME type declared for the upload; defaults to `None`.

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

*SupportAttachmentResult*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.support.upload_attachment(
        ticket_id="",
        file_path_or_bytes=None,
    )
```
