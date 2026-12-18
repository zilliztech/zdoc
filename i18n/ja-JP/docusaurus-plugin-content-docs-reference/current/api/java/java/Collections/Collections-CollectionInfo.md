---
title: "CollectionInfo | Java"
slug: /java/java/Collections-CollectionInfo
sidebar_label: "CollectionInfo"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`listCollections()` のレスポンスに含まれる 1 つのコレクションについて説明します。 | Java"
type: origin
token: shared-Collections-CollectionInfo
displayed_sidebar: javaSidebar

---

# CollectionInfo

`listCollections()` のレスポンスに含まれる 1 つのコレクションについて説明します。

```java
class io.milvus.v2.service.collection.CollectionInfo
```

**メソッド：**

- **getCollectionName()** (*String*)

    コレクションの名前です。

- **getShardNum()** (*Integer*)

    コレクションのシャード数です。

## 例\{#example}

```java
ListCollectionsResp resp = client.listCollections(ListCollectionsReq.builder().build());
resp.getCollectionInfos().forEach(info ->
    System.out.println(info.getCollectionName() + ", shards: " + info.getShardNum()));
```
