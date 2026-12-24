---
title: "iter_customer_managed_encryption_keys() | Cloud"
slug: /cloud-sdk/services/customer_managed_encryption_key_operations/iter_customer_managed_encryption_keys
sidebar_label: "iter_customer_managed_encryption_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate over all items returned by list_customer_managed_encryption_keys, fetching successive pages. | Cloud"
sidebar_position: 98
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_customer_managed_encryption_keys()

Iterate over all items returned by list_customer_managed_encryption_keys, fetching successive pages.

## Request syntax\{#request-syntax}

```python
iter_customer_managed_encryption_keys(
    project_id: str,
    current_page: int,
    page_size: int,
    region_id: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **project_id** (*str*) -

    **[REQUIRED]**

    Zilliz Cloud project identifier.
- **current_page** (*int*) -

    **[REQUIRED]**

    Page number to return, using 1-based indexing.
- **page_size** (*int*) -

    **[REQUIRED]**

    Number of items returned on each page.
- **region_id** (*str | None*) -

    Cloud region identifier, for example `aws-us-west-2`.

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
    for item in client.customer_managed_encryption_key_operations.iter_customer_managed_encryption_keys(
        project_id="proj-xxxxxxxxxxxxxxxxxxxx",
        current_page=1,
        page_size=10,
    ):
        print(item)
```
