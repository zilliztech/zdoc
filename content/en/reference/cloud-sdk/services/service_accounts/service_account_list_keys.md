---
title: "service_account_list_keys() | Cloud"
slug: /cloud-sdk/services/service_accounts/service_account_list_keys
sidebar_label: "service_account_list_keys()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Lists the API keys belonging to a service account via `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys`. | Cloud"
sidebar_position: 159
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# service_account_list_keys()

Lists the API keys belonging to a service account via `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys`.

## Request syntax\{#request-syntax}

```python
service_account_list_keys(
    service_account_id: str,
    api_key_id: str | None = None,
    current_page: int | None = None,
    page_size: int | None = None,
    name: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/serviceAccounts/{serviceAccountId}/apiKeys`

**PARAMETERS:**

- **service_account_id** (*str*) -

    **[REQUIRED]**

    Identifier of the service account whose API keys are listed.
- **api_key_id** (*str | None*) -

    Optional ID of a service account API key.
- **current_page** (*int | None*) -

    Page number to retrieve, using 1-based indexing.
- **page_size** (*int | None*) -

    Number of items included on each page of results.
- **name** (*str | None*) -

    Name of either the service account or the API key.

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

**PAGINATION:** Paged with mode `page_number`, page=`current_page`, size=`page_size`, items=`apiKeys`, count=`count`

**RETURN TYPE:**

*Any*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.service_accounts.service_account_list_keys(
        service_account_id="sa-xxxxxxxx",
        page_size=10,
    )
```
