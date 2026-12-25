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
description: "全局发票客户端，新增了对 PDF 数据进行经过校验的 Base64 解码并转换为字节的功能。 | Cloud"
sidebar_position: 58
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# invoices

全局发票客户端，新增了对 PDF 数据进行经过校验的 Base64 解码并转换为字节的功能。

`zilliz_sdk.control.invoices` 中的 `InvoicesClient` 类表示全局发票命名空间，并增加了将 Base64 PDF 数据经校验解码为字节的功能。

## 客户端\{#client}

```python
zilliz_sdk.control.invoices.InvoicesClient
```

- 客户端: `InvoicesClient` — `client.billing.invoices`
- 全局控制面

## 方法\{#methods}
- [`download_invoice_pdf()`](./invoices/download_invoice_pdf.md)
- [`download_invoice_pdf_bytes()`](./invoices/download_invoice_pdf_bytes.md)
- [`get_invoices()`](./invoices/get_invoices.md)
- [`iter_invoices()`](./invoices/iter_invoices.md)
- [`list_invoices()`](./invoices/list_invoices.md)
