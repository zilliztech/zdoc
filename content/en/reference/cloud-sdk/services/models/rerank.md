---
title: "rerank() | Cloud"
slug: /cloud-sdk/services/models/rerank
sidebar_label: "rerank()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Rerank candidate documents via the Unified Model Gateway (`POST /v2/model/rerank`). | Cloud"
sidebar_position: 389
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# rerank()

Rerank candidate documents via the Unified Model Gateway (`POST /v2/model/rerank`).

## Request syntax\{#request-syntax}

```python
rerank(
    query: str,
    documents: Sequence[str | Mapping[str, Any]],
    model: str,
    top_n: int | None = None,
    return_documents: bool | None = None,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **query** (*str*) -

    **[REQUIRED]**

    Query text to score against the documents.
- **documents** (*Sequence[str | Mapping[str, Any]]*) -

    **[REQUIRED]**

    Candidate documents to rerank.
- **model** (*str*) -

    **[REQUIRED]**

    Rerank model identifier (for example, `voyage/rerank-2.5`).
- **top_n** (*int | None*) -

    Number of top rerank results to return.
- **return_documents** (*bool | None*) -

    Whether to return documents with rerank results.
- **headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers for the Model Gateway request.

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

*dict[str, Any]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    result = client.models.rerank(
        query="How do I reset my password?",
        documents=[
            "Reset your password from Account Settings.",
            "Download your latest invoice.",
        ],
        model="voyage/rerank-2.5",
        top_n=1,
    )
```
