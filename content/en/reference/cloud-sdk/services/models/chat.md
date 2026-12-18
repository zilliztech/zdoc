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
description: "Create a chat completion via the Unified Model Gateway (`POST /v2/model/chat/completions`). | Cloud"
sidebar_position: 384
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# chat()

Create a chat completion via the Unified Model Gateway (`POST /v2/model/chat/completions`).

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
- **model** (*str*) -

    **[REQUIRED]**
- **temperature** (*float | None*) -
- **max_tokens** (*int | None*) -
- **headers** (*Mapping[str, str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any] | Iterator[dict[str, Any]]*
