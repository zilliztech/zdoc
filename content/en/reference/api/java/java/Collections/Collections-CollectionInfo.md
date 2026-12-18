---
title: "CollectionInfo | Java"
slug: /java/java/Collections-CollectionInfo
sidebar_label: "CollectionInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Describes one collection in the response of `listCollections()`. | Java"
type: origin
token: shared-Collections-CollectionInfo
displayed_sidebar: javaSidebar

---

# CollectionInfo

Describes one collection in the response of `listCollections()`.

```java
class io.milvus.v2.service.collection.CollectionInfo
```

**METHODS:**

- **getCollectionName()** (*String*)

    The name of the collection.

- **getShardNum()** (*Integer*)

    The number of shards of the collection.

## Example\{#example}

```java
ListCollectionsResp resp = client.listCollections(ListCollectionsReq.builder().build());
resp.getCollectionInfos().forEach(info ->
    System.out.println(info.getCollectionName() + ", shards: " + info.getShardNum()));
```
