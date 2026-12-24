---
title: "aliases | Cloud"
slug: /cloud-sdk/services/milvus/aliases
sidebar_label: "aliases"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "Collection alias operations for Milvus, covering the /v2/vectordb/aliases/* endpoints. | Cloud"
sidebar_position: 310
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# aliases

Collection alias operations for Milvus, covering the /v2/vectordb/aliases/* endpoints.

This service manages collection aliases in Milvus through the `/v2/vectordb/aliases/*` endpoints. It is implemented in the `zilliz_sdk.data.milvus_rest` module.

## Client\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusAliasesClient
```

- Client: `MilvusAliasesClient` — `client.milvus.aliases`
- Data plane

## Methods\{#methods}
- [`alter()`](./aliases/alter.md)
- [`create()`](./aliases/create.md)
- [`describe()`](./aliases/describe.md)
- [`drop()`](./aliases/drop.md)
- [`list()`](./aliases/list.md)
