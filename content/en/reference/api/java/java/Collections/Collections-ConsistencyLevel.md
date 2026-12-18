---
title: "ConsistencyLevel | Java"
slug: /java/java/Collections-ConsistencyLevel
sidebar_label: "ConsistencyLevel"
beta: false
added_since: v2.3.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "A ConsistencyLevel instance is an enumeration constant that sets the consistency level of search and query operations on a collection. | Java"
type: docx
token: Q8IidbqKMopplgxSxaicS2o9nwc
sidebar_position: 5
keywords: 
  - open source vector database
  - Vector index
  - vector database open source
  - open source vector db
  - zilliz
  - zilliz cloud
  - cloud
  - ConsistencyLevel
  - javaV230
displayed_sidebar: javaSidebar

---

# ConsistencyLevel

This is an enumeration that provides the following constants.
```java
public enum ConsistencyLevel
```


**Constants:**

- **STRONG**

    Sets the consistency level to **Strong**, with a code value of 0.

- **SESSION**

    Sets the consistency level to **Session**, with a code value of 1.

- **BOUNDED**

    Sets the consistency level to **Bounded**, with a code value of 2.

- **EVENTUALLY**

    Sets the consistency level to **Eventually**, with a code value of 3.

## Example\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .consistencyLevel(ConsistencyLevel.BOUNDED)
        .build());
```
