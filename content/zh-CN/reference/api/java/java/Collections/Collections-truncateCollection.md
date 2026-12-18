---
title: "truncateCollection() | Java"
slug: /java/java/Collections-truncateCollection
sidebar_label: "truncateCollection()"
beta: false
added_since: v2.6.16
last_modified: v2.6.16
deprecate_since: false
notebook: false
description: "此操作会移除 Collection 中的所有数据，同时保留 Collection 的 Schema、索引和别名。 | Java"
type: docx
token: JiLLdfLlPoKWL6xEgOAcdCU3nol
sidebar_position: 35
keywords: 
  - NLP
  - 神经网络
  - 深度学习
  - 知识库
  - Zilliz
  - Zilliz Cloud
  - 云
  - truncateCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# truncateCollection()

此操作会移除 Collection 中的所有数据，同时保留 Collection 的 Schema、索引和别名。

```java
client.truncateCollection(TruncateCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
TruncateCollectionReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .build()
```

**构建器方法：**

- `collectionName(String collectionName)`

    **[必需]**

    要截断的 Collection 的名称。

- `databaseName(String databaseName)`

    包含该 Collection 的 Database 名称。如果未指定，则使用默认 Database。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    指定的 Collection 不存在或服务器无法访问。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.collection.request.TruncateCollectionReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "varchar" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("varchar").dataType(DataType.VarChar).maxLength(256).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Truncate the collection
TruncateCollectionReq req = TruncateCollectionReq.builder()
    .collectionName("my_collection")
    .build();

client.truncateCollection(req);
```
