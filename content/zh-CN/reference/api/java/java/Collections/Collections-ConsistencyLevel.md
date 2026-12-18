---
title: "ConsistencyLevel | Java"
slug: /java/java/Collections-ConsistencyLevel
sidebar_label: "ConsistencyLevel"
beta: false
added_since: v2.3.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "ConsistencyLevel 实例是一个枚举常量，用于设置 Collection 上搜索和查询操作的一致性级别。 | Java"
type: docx
token: Q8IidbqKMopplgxSxaicS2o9nwc
sidebar_position: 5
keywords: 
  - 开源向量 Database
  - 向量索引
  - 向量 Database 开源
  - 开源向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - ConsistencyLevel
  - javaV230
displayed_sidebar: javaSidebar

---

# ConsistencyLevel

这是一个提供以下常量的枚举。
```java
public enum ConsistencyLevel
```


**常量：**

- **STRONG**

    将一致性级别设置为 **Strong**，代码值为 0。

- **SESSION**

    将一致性级别设置为 **Session**，代码值为 1。

- **BOUNDED**

    将一致性级别设置为 **Bounded**，代码值为 2。

- **EVENTUALLY**

    将一致性级别设置为 **Eventually**，代码值为 3。

## 示例\{#example}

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
