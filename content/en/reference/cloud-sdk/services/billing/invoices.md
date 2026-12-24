---
title: "invoices | Cloud"
slug: /cloud-sdk/services/billing/invoices
sidebar_label: "invoices"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Global invoice client that adds validated Base64 decoding of PDF data into bytes. | Cloud"
sidebar_position: 58
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# invoices

Global invoice client that adds validated Base64 decoding of PDF data into bytes.

The `InvoicesClient` class in `zilliz_sdk.control.invoices` represents the global invoice namespace and adds validated decoding of Base64 PDF data into bytes.

## Client\{#client}

```python
zilliz_sdk.control.invoices.InvoicesClient
```

- Client: `InvoicesClient` — `client.billing.invoices`
- Global control plane

## Methods\{#methods}
- [`download_invoice_pdf()`](./invoices/download_invoice_pdf.md)
- [`download_invoice_pdf_bytes()`](./invoices/download_invoice_pdf_bytes.md)
- [`get_invoices()`](./invoices/get_invoices.md)
- [`iter_invoices()`](./invoices/iter_invoices.md)
- [`list_invoices()`](./invoices/list_invoices.md)
