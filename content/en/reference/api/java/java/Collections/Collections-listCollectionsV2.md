---
title: "listCollectionsV2() | Java"
slug: /java/java/Collections-listCollectionsV2
sidebar_label: "listCollectionsV2()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation lists all existing collections in a specified database. | Java"
type: docx
token: Ot93dm25goTTYOxcXsWcbjq0nsb
sidebar_position: 26
keywords: 
  - sentence transformers
  - Recommender systems
  - information retrieval
  - dimension reduction
  - zilliz
  - zilliz cloud
  - cloud
  - ListCollectionsV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# listCollectionsV2()

This operation lists all existing collections in a specified database.

```java
public ListCollectionsResp listCollectionsV2(ListCollectionsReq request)
```

## Request Syntax\{#request-syntax}

```java
listCollectionsV2(ListCollectionsReq.builder()
    .databaseName(String databaseName)
    .build()
)
```

**BUILDER METHODS:**

- `databaseName(String databaseName)`

    The name of the target database. Once specified, this operation returns all collections in the specified database.

**RETURN TYPE:**

*ListCollectionsResp*

**RETURNS:**

A **ListCollectionsResp** object containing a list of collection names. If there is not any collection, an empty list will be returned.

- `getCollectionNames()` (*List&lt;String&gt;*)

    A list of strings containing the names of all existing collections.

- `getCollectionInfos()` (*List&lt;CollectionInfo&gt;*)

    A list of **CollectionInfo** objects. See [CollectionInfo](./Collections-CollectionInfo).

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.collection.request.ListCollectionsReq;
import io.milvus.v2.service.collection.response.ListCollectionsResp;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. List collections
ListCollectionsReq listCollectionReq = ListCollectionsReq.builder()
    .databaseName("default")
    .build();

ListCollectionsResp listAliasResp = client.listCollectionsV2(listCollectionReq);
```
