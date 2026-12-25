---
title: "integrations | Cloud"
slug: /cloud-sdk/services/models/integrations
sidebar_label: "integrations"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Milvus Collection Functions で使用されるグローバル Model Integrations コントロールプレーンのクライアント (`client.models.integrations`)。 | Cloud"
sidebar_position: 417
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# integrations

Milvus Collection Functions で使用されるグローバル Model Integrations コントロールプレーンのクライアント (`client.models.integrations`)。

`client.models.integrations` を通じて、Milvus Collection Functions 用のグローバルな Model Integrations を操作します。このクライアントは、`zilliz_sdk.data.models` モジュールの `ModelIntegrationsClient` クラスによって実装されています。

## Client\{#client}

```python
zilliz_sdk.data.models.ModelIntegrationsClient
```

- Client: `ModelIntegrationsClient` — `client.models.integrations`
- Data plane

## Methods\{#methods}
- [`create()`](./integrations/create.md)
- [`create_model_integration()`](./integrations/create_model_integration.md)
- [`delete()`](./integrations/delete.md)
- [`delete_model_integration()`](./integrations/delete_model_integration.md)
- [`describe_model_integration()`](./integrations/describe_model_integration.md)
- [`get()`](./integrations/get.md)
- [`iter()`](./integrations/iter.md)
- [`iter_model_integrations()`](./integrations/iter_model_integrations.md)
- [`list()`](./integrations/list.md)
- [`list_model_integrations()`](./integrations/list_model_integrations.md)
- [`update()`](./integrations/update.md)
- [`update_model_integration()`](./integrations/update_model_integration.md)
- [`validate()`](./integrations/validate.md)
- [`validate_model_integration()`](./integrations/validate_model_integration.md)
