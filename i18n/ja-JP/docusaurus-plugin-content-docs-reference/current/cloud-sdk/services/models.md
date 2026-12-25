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
description: "Unified Model Gateway のデータプレーン（`/v2/model`）およびリージョン別コントロールプレーン（`/v2/models`）用のクライアントです。 | Cloud"
sidebar_position: 383
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# models

Unified Model Gateway のデータプレーン（`/v2/model`）およびリージョン別コントロールプレーン（`/v2/models`）用のクライアントです。

このクライアントは、Unified Model Gateway のデータプレーン（`/v2/model`）とリージョン別コントロールプレーン（`/v2/models`）を対象とします。

## Client\{#client}

```python
zilliz_sdk.data.models.ModelsClient
```

- Client: `ModelsClient` — `client.models`
- Data plane

## Methods\{#methods}
- [`chat()`](./models/chat.md)
- [`discover()`](./models/discover.md)
- [`embed()`](./models/embed.md)
- [`list()`](./models/list.md)
- [`probe()`](./models/probe.md)
- [`rerank()`](./models/rerank.md)
- [`trust_identity()`](./models/trust_identity.md)
- [`usage()`](./models/usage.md)

## Sub-clients\{#sub-clients}
- [`credentials`](./models/credentials.md)
- [`endpoints`](./models/endpoints.md)
- [`gateway`](./models/gateway.md)
- [`integrations`](./models/integrations.md)
