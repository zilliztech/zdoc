---
title: "list_jobs() | Cloud"
slug: /cloud-sdk/services/jobs/list_jobs
sidebar_label: "list_jobs()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Retrieve a list of jobs in a cloud region (GET /v2/jobs). | Cloud"
sidebar_position: 123
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_jobs()

Retrieve a list of jobs in a cloud region (GET /v2/jobs).

## Request syntax\{#request-syntax}

```python
list_jobs(
    region_id: str,
    type: str | None = None,
    page_token: str | None = None,
    page_size: int | None = None,
    status: str | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/jobs`

**PARAMETERS:**

- **region_id** (*str*) -

    **[REQUIRED]**

    Required identifier of the cloud region to query, such as `aws-us-west-2`.
- **type** (*str | None*) -

    Optional filter that restricts results to a given job type, such as `SPARK`.
- **page_token** (*str | None*) -

    Opaque pagination cursor obtained from the previous page.
- **page_size** (*int | None*) -

    Controls how many items are returned on each page.
- **status** (*str | None*) -

    Optional status filter that restricts the returned jobs to those in the given status.
- **created_after** (*str | None*) -

    Lower bound for job creation time, expressed in ISO 8601 UTC format.
- **created_before** (*str | None*) -

    Upper bound for job creation time, expressed in ISO 8601 UTC format.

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
    result = client.jobs.list_jobs(
        region_id="aws-us-west-2",
        page_size=10,
    )
```
