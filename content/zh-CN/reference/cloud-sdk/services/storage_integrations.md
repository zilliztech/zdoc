---
title: "storage_integrations | Cloud"
slug: /cloud-sdk/services/storage_integrations
sidebar_label: "storage_integrations"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "全局控制平面上的存储集成操作，通过 GeneratedStorageIntegrationsClient 提供。 | Cloud"
sidebar_position: 163
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# storage_integrations

全局控制平面上的存储集成操作，通过 GeneratedStorageIntegrationsClient 提供。

此服务汇总了为存储集成生成的全局控制面操作。这些操作通过 zilliz_sdk.control._generated.global_plane.storage_integrations 模块中的 GeneratedStorageIntegrationsClient 提供。

## 客户端\{#client}

```python
zilliz_sdk.control._generated.global_plane.storage_integrations.GeneratedStorageIntegrationsClient
```

- 客户端: `GeneratedStorageIntegrationsClient` — `client.storage_integrations`
- 全局控制面

## 方法\{#methods}
- [`create_storage_integration()`](./storage_integrations/create_storage_integration.md)
- [`delete_storage_integration()`](./storage_integrations/delete_storage_integration.md)
- [`describe_storage_integration()`](./storage_integrations/describe_storage_integration.md)
- [`generate_authorization_materials()`](./storage_integrations/generate_authorization_materials.md)
- [`iter_storage_integrations()`](./storage_integrations/iter_storage_integrations.md)
- [`list_storage_integrations()`](./storage_integrations/list_storage_integrations.md)
- [`validate_storage_integration()`](./storage_integrations/validate_storage_integration.md)
