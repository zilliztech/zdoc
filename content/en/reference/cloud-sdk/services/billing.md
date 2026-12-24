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
description: "Control-plane billing namespace exposing `client.billing.usage` and `client.billing.invoices`. | Cloud"
sidebar_position: 57
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# billing

Control-plane billing namespace exposing `client.billing.usage` and `client.billing.invoices`.

The global billing namespace is implemented by the `BillingClient` class in the `zilliz_sdk.control.billing` module. It exposes the child namespaces `client.billing.usage` and `client.billing.invoices`.

## Client\{#client}

```python
zilliz_sdk.control.billing.BillingClient
```

- Client: `BillingClient` — `client.billing`
- Global control plane

## Sub-clients\{#sub-clients}
- [`invoices`](./billing/invoices.md)
- [`usage`](./billing/usage.md)
