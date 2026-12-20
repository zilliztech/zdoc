---
title: "iter_spark_applications() | Cloud"
slug: /cloud-sdk/services/notebooks/iter_spark_applications
sidebar_label: "iter_spark_applications()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_spark_applications across pages. | Cloud"
sidebar_position: 228
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_spark_applications()

Iterate all items from list_spark_applications across pages.

## Request syntax\{#request-syntax}

```python
iter_spark_applications(
    project_id: str | None = None,
    region_id: str | None = None,
    states: str | None = None,
    owner_type: str | None = None,
    notebook_id: str | None = None,
    search: str | None = None,
    submitted_by_me: bool | None = None,
    requested_after: str | None = None,
    requested_before: str | None = None,
    after_id: int | None = None,
    limit: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str | None*) -

    Identifier of the Zilliz Cloud project.
- **region_id** (*str | None*) -

    Identifier of the cloud region (for example, `aws-us-west-2`).
- **states** (*str | None*) -

    Comma-separated lifecycle states (for example, `RUNNING,SUCCEEDED`).
- **owner_type** (*str | None*) -

    Filter by owner type (`NOTEBOOK` or `PRINCIPAL`).
- **notebook_id** (*str | None*) -

    Identifier of the Notebook.
- **search** (*str | None*) -

    Case-insensitive keyword search filter.
- **submitted_by_me** (*bool | None*) -

    Only return resources submitted by the current user.
- **requested_after** (*str | None*) -

    ISO 8601 UTC lower bound on request timestamp.
- **requested_before** (*str | None*) -

    ISO 8601 UTC upper bound on request timestamp.
- **after_id** (*int | None*) -

    Opaque cursor from the previous page (`nextAfterId`); cannot be combined with `page`.
- **limit** (*int | None*) -

    Maximum number of items to return.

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
    for item in client.notebooks.iter_spark_applications(limit=10):
        print(item)
```
