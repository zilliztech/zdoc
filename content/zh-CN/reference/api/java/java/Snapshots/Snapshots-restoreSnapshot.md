---
title: "restoreSnapshot() | Java"
slug: /java/java/Snapshots-restoreSnapshot
sidebar_label: "restoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会启动一个异步任务，将快照恢复到目标 Collection。 | Java"
type: docx
token: SF5wdcArioRIsxxVzNjcgIhJnrc
sidebar_position: 8
keywords: 
  - LLM 作为评判器
  - 混合向量搜索
  - 视频去重
  - 视频相似性搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - restoreSnapshot()
  - javaV230
displayed_sidebar: javaSidebar

---

# restoreSnapshot()

此操作会启动一个异步任务，将快照恢复到目标 Collection。

```java
public RestoreSnapshotResp restoreSnapshot(RestoreSnapshotReq request)
```

## 请求语法\{#request-syntax}

```java
restoreSnapshot(RestoreSnapshotReq.builder()
    .snapshotName(String snapshotName)
    .sourceCollectionName(String sourceCollectionName)
    .targetCollectionName(String targetCollectionName)
    .sourceDbName(String sourceDbName)
    .targetDbName(String targetDbName)
    .build()
)
```

**构建器方法：**

- `snapshotName(String snapshotName)`

    快照的名称。

- `sourceCollectionName(String sourceCollectionName)`

    创建快照时所使用的 Collection 的名称。

- `targetCollectionName(String targetCollectionName)`

    快照要恢复到的 Collection 的名称。

- `sourceDbName(String sourceDbName)`

    包含源 Collection 的 Database。如果省略，则使用当前 Database。

- `targetDbName(String targetDbName)`

    要在其中创建恢复后 Collection 的 Database。如果省略，则使用当前 Database。

**返回类型：**

*RestoreSnapshotResp*

**返回：**

一个包含恢复快照任务 ID 的 **RestoreSnapshotResp** 对象。

- `getJobId()` （*Long*）

    恢复任务的 ID。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当缺少必需参数、数值参数超出范围，或服务器针对此操作返回错误时，会引发此异常。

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
import io.milvus.v2.service.snapshot.request.RestoreSnapshotReq;
import io.milvus.v2.service.snapshot.response.RestoreSnapshotResp;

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

// 4. Restore the snapshot to a new collection
RestoreSnapshotReq request = RestoreSnapshotReq.builder()
    .snapshotName("book_chunks_backup")
    .sourceCollectionName("book_chunks")
    .targetCollectionName("book_chunks_restored")
    .sourceDbName("default")
    .targetDbName("default")
    .build();

RestoreSnapshotResp response = client.restoreSnapshot(request);
```
