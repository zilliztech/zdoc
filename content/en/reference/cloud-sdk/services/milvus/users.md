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
description: "Milvus database user management operations exposed through `/v2/vectordb/users/*` and available on Dedicated only. | Cloud"
sidebar_position: 367
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# users

Milvus database user management operations exposed through `/v2/vectordb/users/*` and available on Dedicated only.

The `MilvusUsersClient` provides operations for managing Milvus database users. Its methods target the `/v2/vectordb/users/*` endpoints and apply to Dedicated only.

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
