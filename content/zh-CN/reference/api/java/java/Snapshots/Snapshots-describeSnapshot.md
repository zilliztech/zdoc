---
title: "describeSnapshot() | Java"
slug: /java/java/Snapshots-describeSnapshot
sidebar_label: "describeSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作获取快照的详细元数据。 | Java"
type: docx
token: CJEzd0riyoJkcUxdYvjcKPoWn3c
sidebar_position: 2
keywords: 
  - 相似度搜索
  - 多模态 RAG
  - LLM 幻觉
  - 混合搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - describeSnapshot()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeSnapshot()

此操作获取快照的详细元数据。

```java
public DescribeSnapshotResp describeSnapshot(DescribeSnapshotReq request)
```

## 请求语法\{#request-syntax}

```java
describeSnapshot(DescribeSnapshotReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .snapshotName(String snapshotName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    包含该 Collection 的 Database 名称。如果省略，则使用当前 Database。

- `collectionName(String collectionName)`

    与快照操作关联的 Collection 名称。

- `snapshotName(String snapshotName)`

    快照的名称。

**返回类型：**

*DescribeSnapshotResp*

**返回：**

包含快照元数据的 **DescribeSnapshotResp** 对象。

- `getName()` (*String*)

    快照的名称。

- `getDescription()` (*String*)

    快照的描述。

- `getCollectionName()` (*String*)

    创建该快照所用的 Collection 名称。

- `getPartitionNames()` (*List\<String\>*)

    快照中包含的 Partition 名称。

- `getCreateTs()` (*Long*)

    快照的创建时间戳。

- `getS3Location()` (*String*)

    快照的存储位置。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当缺少必需参数、数值参数超出范围，或服务器对此操作返回错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.snapshot.request.CreateSnapshotReq;
import io.milvus.v2.service.snapshot.request.DescribeSnapshotReq;
import io.milvus.v2.service.snapshot.response.DescribeSnapshotResp;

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
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("book_chunks")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Create a snapshot of the collection
client.createSnapshot(CreateSnapshotReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .snapshotName("book_chunks_backup")
    .build());

// 4. Describe the snapshot
DescribeSnapshotReq request = DescribeSnapshotReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .snapshotName("book_chunks_backup")
    .build();

DescribeSnapshotResp response = client.describeSnapshot(request);
```
