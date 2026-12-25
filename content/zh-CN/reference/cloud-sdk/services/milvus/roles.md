---
title: "roles | Cloud"
slug: /cloud-sdk/services/milvus/roles
sidebar_label: "roles"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "处理 /v2/vectordb/roles/* 下用于角色的 Milvus 访问控制操作，仅适用于 Dedicated。 | Cloud"
sidebar_position: 351
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# roles

处理 /v2/vectordb/roles/* 下用于角色的 Milvus 访问控制操作，仅适用于 Dedicated。

此服务涵盖 Milvus 访问控制角色操作。其请求使用 `/v2/vectordb/roles/*` 路径，且仅在 Dedicated 上受支持。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusRolesClient
```

- 客户端: `MilvusRolesClient` — `client.milvus.roles`
- 数据面

## 方法\{#methods}
- [`create()`](./roles/create.md)
- [`describe()`](./roles/describe.md)
- [`drop()`](./roles/drop.md)
- [`grant_privilege()`](./roles/grant_privilege.md)
- [`list()`](./roles/list.md)
- [`revoke_privilege()`](./roles/revoke_privilege.md)
