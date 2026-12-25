---
title: "external_collections | Cloud"
slug: /cloud-sdk/services/milvus/external_collections
sidebar_label: "external_collections"
sidebar_class_name: verbatim-label
beta: true
added_since: false
last_modified: false
deprecate_since: false
channel: next
description: "`/v2/vectordb/jobs/external_collection/*` 下的 Milvus 外部集合作业操作。 | Cloud"
sidebar_position: 334
sidebar_custom_props:
  channel: next
displayed_sidebar: cloudSdkSidebar
---

# external_collections

`/v2/vectordb/jobs/external_collection/*` 下的 Milvus 外部集合作业操作。

使用 `MilvusExternalCollectionsClient` 管理 Milvus 中外部 collection 的任务。

## 客户端\{#client}

```python
zilliz_sdk.data.milvus_rest.MilvusExternalCollectionsClient
```

- 客户端: `MilvusExternalCollectionsClient` — `client.milvus.external_collections`
- 数据面

## 方法\{#methods}
- [`describe()`](./external_collections/describe.md)
- [`list()`](./external_collections/list.md)
- [`refresh()`](./external_collections/refresh.md)
