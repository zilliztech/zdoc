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
description: "Client for the Unified Model Gateway data plane (`/v2/model`) and the regional control plane (`/v2/models`). | Cloud"
sidebar_position: 383
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# models

Client for the Unified Model Gateway data plane (`/v2/model`) and the regional control plane (`/v2/models`).

This client covers the Unified Model Gateway data plane (`/v2/model`) and the regional control plane (`/v2/models`).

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
