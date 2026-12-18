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
- **documents** (*Sequence[str | Mapping[str, Any]]*) -

    **[REQUIRED]**
- **model** (*str*) -

    **[REQUIRED]**
- **top_n** (*int | None*) -
- **return_documents** (*bool | None*) -
- **headers** (*Mapping[str, str] | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*dict[str, Any]*
