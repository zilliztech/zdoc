---
title: "download_invoice_pdf() | Cloud"
slug: /cloud-sdk/services/billing/invoices/download_invoice_pdf
sidebar_label: "download_invoice_pdf()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download Invoice PDF (GET /v2/invoices/\\{INVOICE_ID\\}/downloadPdf). | Cloud"
sidebar_position: 59
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download_invoice_pdf()

Download Invoice PDF (GET /v2/invoices/\{INVOICE_ID\}/downloadPdf).

## Request syntax\{#request-syntax}

```python
download_invoice_pdf(
    invoice_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    return_raw: bool = False,
    timeout: float | tuple[float, float] | None = None,
) -> Any
```

**RESTFUL API:** Same operation in the RESTful API reference: [RESTful API](/reference/restful) — `GET /v2/invoices/{INVOICE_ID}/downloadPdf`

**PARAMETERS:**

- **invoice_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*Any*
