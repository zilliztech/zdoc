---
title: "billing | Cloud"
slug: /cloud-sdk/services/billing
sidebar_label: "billing"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`client.billing.usage` と `client.billing.invoices` を公開するコントロールプレーンの請求名前空間。 | Cloud"
sidebar_position: 57
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# billing

`client.billing.usage` と `client.billing.invoices` を公開するコントロールプレーンの請求名前空間。

グローバル billing 名前空間は、`zilliz_sdk.control.billing` モジュールの `BillingClient` クラスによって実装されています。子名前空間 `client.billing.usage` と `client.billing.invoices` を公開します。

## Client\{#client}

```python
zilliz_sdk.control.billing.BillingClient
```

- Client: `BillingClient` — `client.billing`
- Global control plane

## Sub-clients\{#sub-clients}
- [`invoices`](./billing/invoices.md)
- [`usage`](./billing/usage.md)
