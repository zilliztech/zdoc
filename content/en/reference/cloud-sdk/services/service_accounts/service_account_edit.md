---
title: "service_account_edit() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_edit
sidebar_label: "service_account_edit()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Updates a service account via `PATCH /v2/serviceAccounts/{serviceAccountId}`. | Cloud"
sidebar_position: 154
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_edit()

Updates a service account via `PATCH /v2/serviceAccounts/{serviceAccountId}`.

## Request syntax\{#request-syntax}

```python
service_account_edit(
    service_account_id: str,
    name: str | None = None,
    description: str | None = None,
    status: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_body: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `PATCH /v2/serviceAccounts/{serviceAccountId}`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**

    The identifier of the service account being updated.
- **name** (*str | None*) -

    Optional name to set for the service account.
- **description** (*str | None*) -

    Optional description for the service account.
- **status** (*str | None*) -

    The status filter for service accounts or API keys.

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
    result = client.service_accounts.service_account_edit(
        service_account_id="sa-xxxxxxxx",
        name="daily-import",
        description="Updated from the Python SDK.",
    )
```
