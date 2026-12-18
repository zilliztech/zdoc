---
title: "batchDescribeCollection() | Java"
slug: /java/java/Collections-batchDescribeCollection
sidebar_label: "batchDescribeCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会批量获取多个 Collection 的描述。 | Java"
type: docx
token: B4CpdqvN7oZy3zxB9fscTAG8n7E
sidebar_position: 30
keywords: 
  - 自然语言处理 Database
  - 低成本向量 Database
  - 托管向量 Database
  - Pinecone 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - batchDescribeCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# batchDescribeCollection()

此操作会批量获取多个 Collection 的描述。

```java
public List<DescribeCollectionResp> batchDescribeCollection(BatchDescribeCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
batchDescribeCollection(BatchDescribeCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionNames(List<String> collectionNames)
    .collectionIds(List<Long> collectionIds)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 名称。如果未指定，则默认为当前 Database。

- `collectionNames(List<String> collectionNames)`

    要批量描述的 Collection 名称列表。

- `collectionIds(List<Long> collectionIds)`

    要批量描述的 Collection ID 列表。

**返回类型：**

*List\<DescribeCollectionResp\>*

**返回：**

返回 **DescribeCollectionResp** 对象列表，每个所请求的 Collection 对应一个对象。有关每个 **DescribeCollectionResp** 的字段，请参见 [describeCollection](./Collections-describeCollection)。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

返回按名称或 ID 选择的多个 Collection 的元数据。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.BatchDescribeCollectionReq;
import io.milvus.v2.service.collection.response.DescribeCollectionResp;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create two collections
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
for (String name : Arrays.asList("books", "articles")) {
    client.createCollection(CreateCollectionReq.builder()
            .collectionName(name)
            .collectionSchema(collectionSchema)
            .indexParams(Collections.singletonList(indexParam))
            .build());
}

// 3. Batch describe the collections
List<DescribeCollectionResp> collections = client.batchDescribeCollection(
    BatchDescribeCollectionReq.builder()
        .databaseName("default")
        .collectionNames(Arrays.asList("books", "articles"))
        .build());
```
