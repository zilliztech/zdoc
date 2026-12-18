---
title: "get_invoices() | Cloud"
slug: /cloud-sdk/services/billing/invoices/get_invoices
sidebar_label: "get_invoices()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Describe Invoice (GET /v2/invoices/\\{INVOICE_ID\\}). | Cloud"
sidebar_position: 61
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# get_invoices()

Describe Invoice (GET /v2/invoices/\{INVOICE_ID\}).

## Request syntax\{#request-syntax}

```python
get_invoices(
    invoice_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/invoices/{INVOICE_ID}`

**PARAMETERS:**

- **invoice_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**ITERATION:** `iter_invoices(...)` walks every page of this operation — see [`iter_invoices()`](./iter_invoices.md).

**RETURN TYPE:**

*Any*
