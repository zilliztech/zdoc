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
- **model** (*str*) -

    **[REQUIRED]**
- **encoding_format** (*str | None*) -
- **dimensions** (*int | None*) -
- **input_type** (*str | None*) -
- **headers** (*Mapping[str, str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
