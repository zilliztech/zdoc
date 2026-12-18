---
title: "download_invoice_pdf_bytes() | Cloud"
slug: /cloud-sdk/services/billing/invoices/download_invoice_pdf_bytes
sidebar_label: "download_invoice_pdf_bytes()"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Download an invoice PDF and decode the Base64 JSON payload into raw PDF bytes. | Cloud"
sidebar_position: 60
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# download_invoice_pdf_bytes()

Download an invoice PDF and decode the Base64 JSON payload into raw PDF bytes.

## Request syntax\{#request-syntax}

```python
download_invoice_pdf_bytes(
    invoice_id: str,
    extra_query: Mapping[str, Any] | None = None,
    extra_headers: Mapping[str, str] | None = None,
    timeout: float | tuple[float, float] | None = None,
) -> bytes
```

**PARAMETERS:**

- **invoice_id** (*str*) -

    **[REQUIRED]**

**TRANSPORT PARAMETERS:** Every method also accepts the transport kwargs `extra_query`, `extra_body`, `extra_headers`, `return_raw` and `timeout`; they are omitted from the parameter list below.

**RETURN TYPE:**

*bytes*
