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
description: "Milvus access-control role operations (/v2/vectordb/roles/*, Dedicated only). | Cloud"
sidebar_position: 351
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# roles

Milvus access-control role operations (/v2/vectordb/roles/*, Dedicated only).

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
