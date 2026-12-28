---
title: "submit() | Cloud"
slug: /cloud-sdk/services/support/submit
sidebar_label: "submit()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Submit a Zilliz Cloud support ticket (authenticated or anonymous) with secret redaction. | Cloud"
sidebar_position: 510
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# submit()

Submit a Zilliz Cloud support ticket (authenticated or anonymous) with secret redaction.

## Request syntax\{#request-syntax}

```python
submit(
    title: str,
    description: str,
    email: str | None = None,
    attachments: Sequence[AttachmentInput] | None = None,
    cluster_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    source: str | None = None,
    include_trace: bool = True,
    dry_run: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> SupportTicketResult
```

**PARAMETERS:**

- **title** (*str*) -

    **[REQUIRED]**

    Short summary of the issue, used as the ticket title.
- **description** (*str*) -

    **[REQUIRED]**

    Optional description of the resource.
- **email** (*str | None*) -

    Organization member email address.
- **attachments** (*Sequence[AttachmentInput] | None*) -

    The `attachments` argument.
- **cluster_id** (*str | None*) -

    Identifier of the cluster.
- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **source** (*str | None*) -

    Local file or directory to upload.
- **include_trace** (*bool*) -

    Attach diagnostic trace logs to the ticket; defaults to `true`.
- **dry_run** (*bool*) -

    The `dry_run` argument.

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

*SupportTicketResult*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.support.submit(
        title="",
        description="Created from the Python SDK.",
    )
```
