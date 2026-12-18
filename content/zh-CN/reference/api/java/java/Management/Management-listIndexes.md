---
title: "listIndexes() | Java"
slug: /java/java/Management-listIndexes
sidebar_label: "listIndexes()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出特定 Collection 中某个字段上的索引。 | Java"
type: docx
token: Lq2vdHAmAo7m6axzZOpcWdkcnzd
sidebar_position: 12
keywords: 
  - AI 幻觉
  - AI 智能体
  - 语义搜索
  - 异常检测
  - zilliz
  - zilliz cloud
  - 云
  - listIndexes()
  - javaV230
displayed_sidebar: javaSidebar

---

# listIndexes()

此操作会列出特定 Collection 中某个字段的索引。

```java
public List<String> listIndexes(ListIndexesReq request)
```

## 请求语法\{#request-syntax}

```java
listIndexes(ListIndexesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .fieldName(String fieldName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所在的 Database 名称。

- `collectionName(String collectionName)`

    Collection 的名称。

- `fieldName(String fieldName)`

    目标字段的名称。

**返回：**

*List&lt;String&gt;*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.index.request.ListIndexesReq;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Create an index for the field "vector"
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. List the indexes on the collection
ListIndexesReq listIndexesReq = ListIndexesReq.builder()
        .collectionName("test")
        .build();
List<String> indexes = client.listIndexes(listIndexesReq);
```
