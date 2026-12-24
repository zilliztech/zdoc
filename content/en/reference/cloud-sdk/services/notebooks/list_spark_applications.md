---
title: "list_spark_applications() | Cloud"
slug: /cloud-sdk/services/notebooks/list_spark_applications
sidebar_label: "list_spark_applications()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "List Spark applications in a project and region that are visible to the caller (GET /v2/spark/applications). | Cloud"
sidebar_position: 244
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# list_spark_applications()

List Spark applications in a project and region that are visible to the caller (GET /v2/spark/applications).

## Request syntax\{#request-syntax}

```python
list_spark_applications(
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
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** RESTful API operation: `GET /v2/spark/applications`

**PARAMETERS:**

- **project_id** (*str | None*) -

    The Zilliz Cloud project identifier.
- **region_id** (*str | None*) -

    The cloud region identifier, such as `aws-us-west-2`.
- **states** (*str | None*) -

    Lifecycle states to include, supplied as a comma-separated list (for example, `RUNNING,SUCCEEDED`).
- **owner_type** (*str | None*) -

    Restricts results to a specific owner type: `NOTEBOOK` or `PRINCIPAL`.
- **notebook_id** (*str | None*) -

    The identifier assigned to the Notebook.
- **search** (*str | None*) -

    Filters results by a case-insensitive keyword match.
- **submitted_by_me** (*bool | None*) -

    When set, restricts results to resources submitted by the current user.
- **requested_after** (*str | None*) -

    Lower bound for the request timestamp, expressed in ISO 8601 UTC.
- **requested_before** (*str | None*) -

    Upper bound for the request timestamp, expressed in ISO 8601 UTC.
- **after_id** (*int | None*) -

    Cursor value taken from `nextAfterId` on the preceding page; do not combine it with `page`.
- **limit** (*int | None*) -

    Caps how many items are returned in a single response.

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

**PAGINATION:** Paged with mode `after_id`, page=`after_id`, size=`limit`, items=`records`, cursor=`nextAfterId`

**ITERATION:** `iter_spark_applications(...)` walks every page of this operation — see [`iter_spark_applications()`](./iter_spark_applications.md).

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.notebooks.list_spark_applications(limit=10)
```
