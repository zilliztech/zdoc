---
title: "users | Cloud"
slug: /cloud-sdk/services/milvus/users
sidebar_label: "users"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "通过 `/v2/vectordb/users/*` 暴露的 Milvus 数据库用户管理操作，仅在 Dedicated 上可用。 | Cloud"
sidebar_position: 367
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# users

通过 `/v2/vectordb/users/*` 暴露的 Milvus 数据库用户管理操作，仅在 Dedicated 上可用。

`MilvusUsersClient` 提供用于管理 Milvus 数据库用户的操作。其方法面向 `/v2/vectordb/users/*` 端点，仅适用于 Dedicated。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusUsersClient
```

- 客户端: `MilvusUsersClient` — `client.milvus.users`
- 数据面

## 方法\{#methods}
- [`create()`](./users/create.md)
- [`describe()`](./users/describe.md)
- [`drop()`](./users/drop.md)
- [`grant_role()`](./users/grant_role.md)
- [`list()`](./users/list.md)
- [`revoke_role()`](./users/revoke_role.md)
- [`update_password()`](./users/update_password.md)
