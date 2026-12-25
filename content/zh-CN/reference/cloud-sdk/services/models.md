---
title: "models | Cloud"
slug: /cloud-sdk/services/models
sidebar_label: "models"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "统一模型网关数据面（`/v2/model`）和区域控制面（`/v2/models`）的客户端。 | Cloud"
sidebar_position: 383
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# models

统一模型网关数据面（`/v2/model`）和区域控制面（`/v2/models`）的客户端。

此客户端涵盖 Unified Model Gateway 数据平面（`/v2/model`）和区域控制平面（`/v2/models`）。

## 客户端\{#client}

```python
zilliz_sdk.data.models.ModelsClient
```

- 客户端: `ModelsClient` — `client.models`
- 数据面

## 方法\{#methods}
- [`chat()`](./models/chat.md)
- [`discover()`](./models/discover.md)
- [`embed()`](./models/embed.md)
- [`list()`](./models/list.md)
- [`probe()`](./models/probe.md)
- [`rerank()`](./models/rerank.md)
- [`trust_identity()`](./models/trust_identity.md)
- [`usage()`](./models/usage.md)

## 子客户端\{#sub-clients}
- [`credentials`](./models/credentials.md)
- [`endpoints`](./models/endpoints.md)
- [`gateway`](./models/gateway.md)
- [`integrations`](./models/integrations.md)
