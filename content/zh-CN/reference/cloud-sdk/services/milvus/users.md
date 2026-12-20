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
description: "Milvus 数据库用户操作（/v2/vectordb/users/*，仅限 Dedicated）。 | Cloud"
sidebar_position: 367
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# users

Milvus 数据库用户操作（/v2/vectordb/users/*，仅限 Dedicated）。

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
