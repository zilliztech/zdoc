---
title: "restore_version() | Cloud"
slug: /cloud-sdk/services/notebooks/restore_version
sidebar_label: "restore_version()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Restore a Notebook's current draft from a saved immutable HISTORY version. | Cloud"
sidebar_position: 255
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# restore_version()

Restore a Notebook's current draft from a saved immutable HISTORY version.

## Request syntax\{#request-syntax}

```python
restore_version(
    notebook_id: str,
    version_id: str,
    expected_edit_seq: int | None = None,
    request_id: str | None = None,
    project_id: str | None = None,
    region_id: str | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
    **kwargs,
) -> Any
```

**PARAMETERS:**

- **notebook_id** (*str*) -

    **[REQUIRED]**

    Identifier of the Notebook whose current draft is restored from a saved HISTORY version.
- **version_id** (*str*) -

    **[REQUIRED]**

    Identifier of the saved HISTORY version to restore into the current Notebook draft.
- **expected_edit_seq** (*int | None*) -

    Expected edit sequence for the Notebook, used to enforce optimistic concurrency.
- **request_id** (*str | None*) -

    Idempotency request ID to supply for the Notebook restore mutation.
- **project_id** (*str | None*) -

    The Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    Identifier of the cloud region, such as `aws-us-west-2`.
- **kwargs** -

    Additional keyword arguments passed through to the underlying client or operation.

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
    result = client.notebooks.restore_version(
        notebook_id="nb-xxxxxxxx",
        version_id="nbv-xxxxxxxx",
    )
```
