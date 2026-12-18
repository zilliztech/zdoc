---
title: "iter_invoices() | Cloud"
slug: /cloud-sdk/services/billing/invoices/iter_invoices
sidebar_label: "iter_invoices()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Iterate all items from list_invoices across pages. | Cloud"
sidebar_position: 62
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# iter_invoices()

Iterate all items from list_invoices across pages.

## Request syntax\{#request-syntax}

```python
iter_invoices(
    page_size: int | None = None,
    current_page: int | None = None,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    max_pages: int = 1000,
    timeout: float | tuple[float, float] | None = None,
) -> Iterator[dict[str, Any]]
```

**PARAMETERS:**

- **page_size** (*int | None*) -
- **current_page** (*int | None*) -

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Iterator[dict[str, Any]]*
