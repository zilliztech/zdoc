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
description: "/v2/vectordb/roles/* 配下のロールに対する Milvus のアクセス制御操作を処理します。Dedicated 専用です。 | Cloud"
sidebar_position: 351
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# roles

/v2/vectordb/roles/* 配下のロールに対する Milvus のアクセス制御操作を処理します。Dedicated 専用です。

このサービスは、Milvus のアクセス制御ロール操作を扱います。そのリクエストは `/v2/vectordb/roles/*` パスを使用し、Dedicated でのみサポートされています。

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusRolesClient
```

- Client: `MilvusRolesClient` — `client.milvus.roles`
- Data plane

## Methods\{#methods}
- [`create()`](./roles/create.md)
- [`describe()`](./roles/describe.md)
- [`drop()`](./roles/drop.md)
- [`grant_privilege()`](./roles/grant_privilege.md)
- [`list()`](./roles/list.md)
- [`revoke_privilege()`](./roles/revoke_privilege.md)
