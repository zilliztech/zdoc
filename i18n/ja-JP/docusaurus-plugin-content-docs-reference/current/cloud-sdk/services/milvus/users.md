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
description: "`/v2/vectordb/users/*` を介して公開され、Dedicated でのみ利用可能な Milvus データベースのユーザー管理操作。 | Cloud"
sidebar_position: 367
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# users

`/v2/vectordb/users/*` を介して公開され、Dedicated でのみ利用可能な Milvus データベースのユーザー管理操作。

`MilvusUsersClient` は、Milvus データベースユーザーを管理するための操作を提供します。そのメソッドは `/v2/vectordb/users/*` エンドポイントを対象とし、Dedicated のみに適用されます。

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusUsersClient
```

- Client: `MilvusUsersClient` — `client.milvus.users`
- Data plane

## Methods\{#methods}
- [`create()`](./users/create.md)
- [`describe()`](./users/describe.md)
- [`drop()`](./users/drop.md)
- [`grant_role()`](./users/grant_role.md)
- [`list()`](./users/list.md)
- [`revoke_role()`](./users/revoke_role.md)
- [`update_password()`](./users/update_password.md)
