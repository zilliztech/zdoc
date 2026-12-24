---
title: "chat() | Cloud"
slug: /cloud-sdk/services/models/chat
sidebar_label: "chat()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Send a chat completion request to the Unified Model Gateway (`POST /v2/model/chat/completions`). | Cloud"
sidebar_position: 384
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# chat()

Send a chat completion request to the Unified Model Gateway (`POST /v2/model/chat/completions`).

## Request syntax\{#request-syntax}

```python
chat(
    messages: Sequence[Mapping[str, Any]],
    model: str,
    temperature: float | None = None,
    max_tokens: int | None = None,
    stream: bool = False,
    extra_body: Mapping[str, Any] | None = None,
    timeout: float | tuple[float, float] | None = None,
    headers: Mapping[str, str] | None = None,
) -> dict[str, Any] | Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **messages** (*Sequence[Mapping[str, Any]]*) -

    **[REQUIRED]**

    Messages to send, formatted as OpenAI chat messages.
- **model** (*str*) -

    **[REQUIRED]**

    Identifier of the chat model to use, such as `openai/gpt-4o-mini`.
- **temperature** (*float | None*) -

    Optional sampling temperature for the chat completion.
- **max_tokens** (*int | None*) -

    Maximum number of tokens allowed for the chat completion.
- **headers** (*Mapping[str, str] | None*) -

    Additional HTTP headers to include in the Model Gateway request.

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

*dict[str, Any] | Iterator[dict[str, Any]]*

## Example\{#example}

```python
from zilliz_sdk import ZillizCloudClient

with ZillizCloudClient() as client:
    reply = client.models.chat(
        [{"role": "user", "content": "Summarize how On-Demand Kite works."}],
        model="openai/gpt-4o-mini",
        temperature=0.2,
        max_tokens=256,
    )
    print(reply["choices"][0]["message"]["content"])

    with client.models.chat(
        [{"role": "user", "content": "Give 3 tips for vector indexing."}],
        model="openai/gpt-4o-mini",
        stream=True,
    ) as stream:
        for chunk in stream:
            print(chunk)
```
