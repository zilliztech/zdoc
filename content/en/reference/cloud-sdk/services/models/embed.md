---
title: "embed() | Cloud"
slug: /cloud-sdk/services/models/embed
sidebar_label: "embed()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Generate text embeddings via the Unified Model Gateway (`POST /v2/model/embeddings`). | Cloud"
sidebar_position: 386
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# embed()

Generate text embeddings via the Unified Model Gateway (`POST /v2/model/embeddings`).

## Request syntax\{#request-syntax}

```python
embed(
    texts: str | Sequence[str],
    model: str,
    encoding_format: str | None = None,
    dimensions: int | None = None,
    input_type: str | None = None,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any]
```

**PARAMETERS:**

- **texts** (*str | Sequence[str]*) -

    **[REQUIRED]**

    Text or list of texts to embed.
- **model** (*str*) -

    **[REQUIRED]**

    Embedding model identifier (for example, `openai/text-embedding-3-small`).
- **encoding_format** (*str | None*) -

    Embedding encoding format (for example, `float`).
- **dimensions** (*int | None*) -

    Output embedding dimensions.
- **input_type** (*str | None*) -

    Embedding input type hint (for example, `search_query` or `search_document`).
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
    result = client.models.embed(
        ["Zilliz Cloud manages scalable vector search."],
        model="openai/text-embedding-3-small",
        dimensions=1536,
    )
```
