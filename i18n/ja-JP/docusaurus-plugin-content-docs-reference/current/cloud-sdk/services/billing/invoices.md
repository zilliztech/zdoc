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
description: "PDF データを検証済みの Base64 からバイトにデコードする処理を追加するグローバル請求書クライアント。 | Cloud"
sidebar_position: 58
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# invoices

PDF データを検証済みの Base64 からバイトにデコードする処理を追加するグローバル請求書クライアント。

`zilliz_sdk.control.invoices` の `InvoicesClient` クラスは、グローバル invoice 名前空間を表し、Base64 PDF データをバイトに検証付きでデコードする機能を追加します。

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
