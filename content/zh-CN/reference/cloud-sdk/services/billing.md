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
description: "控制平面计费命名空间，提供 `client.billing.usage` 和 `client.billing.invoices`。 | Cloud"
sidebar_position: 57
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# billing

控制平面计费命名空间，提供 `client.billing.usage` 和 `client.billing.invoices`。

全局计费命名空间由 `zilliz_sdk.control.billing` 模块中的 `BillingClient` 类实现。它暴露子命名空间 `client.billing.usage` 和 `client.billing.invoices`。

## 客户端\{#client}

```python
zilliz_sdk.control.billing.BillingClient
```

- 客户端: `BillingClient` — `client.billing`
- 全局控制面

## 子客户端\{#sub-clients}
- [`invoices`](./billing/invoices.md)
- [`usage`](./billing/usage.md)
