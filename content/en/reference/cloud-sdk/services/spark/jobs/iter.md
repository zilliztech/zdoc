---
title: "iter() | Cloud"
slug: /cloud-sdk/services/spark/jobs/iter
sidebar_label: "iter()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all Spark batch jobs across pages. | Cloud"
sidebar_position: 462
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter()

Iterate all Spark batch jobs across pages.

## Request syntax\{#request-syntax}

```python
iter(
    region_id: str | None = None,
    page_token: str | None = None,
    page_size: int | None = None,
    status: str | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **region_id** (*str | None*) -
- **page_token** (*str | None*) -
- **page_size** (*int | None*) -
- **status** (*str | None*) -
- **created_after** (*str | None*) -
- **created_before** (*str | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
