---
title: "CollectionInfo | Java"
slug: /java/java/Collections-CollectionInfo
sidebar_label: "CollectionInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "描述 `listCollections()` 响应中的一个 Collection。 | Java"
type: origin
token: shared-Collections-CollectionInfo
displayed_sidebar: javaSidebar

---

# CollectionInfo

描述 `listCollections()` 响应中的一个 Collection。

```java
class io.milvus.v2.service.collection.CollectionInfo
```

**方法：**

- **getCollectionName()**（*String*）

    Collection 的名称。

- **getShardNum()**（*Integer*）

    Collection 的分片数量。

## 示例\{#example}

```java
ListCollectionsResp resp = client.listCollections(ListCollectionsReq.builder().build());
resp.getCollectionInfos().forEach(info ->
    System.out.println(info.getCollectionName() + ", shards: " + info.getShardNum()));
```
