---
title: "getRestoreSnapshotState() | Java"
slug: /java/java/Snapshots-getRestoreSnapshotState
sidebar_label: "getRestoreSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作获取恢复快照任务的状态和进度。 | Java"
type: docx
token: KXdUdGpt7oD3dkxHZcfcIAQBnNg
sidebar_position: 4
keywords: 
  - 图像搜索
  - LLMs
  - 机器学习
  - RAG
  - zilliz
  - zilliz cloud
  - cloud
  - getRestoreSnapshotState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getRestoreSnapshotState()

此操作获取恢复快照任务的状态和进度。

```java
public GetRestoreSnapshotStateResp getRestoreSnapshotState(GetRestoreSnapshotStateReq request)
```

## 请求语法\{#request-syntax}

```java
getRestoreSnapshotState(GetRestoreSnapshotStateReq.builder()
    .jobId(Long jobId)
    .build()
)
```

**构建器方法：**

- `jobId(Long jobId)`

    由 `restoreSnapshot()` 返回的恢复快照任务 ID。

**返回类型：**

*GetRestoreSnapshotStateResp*

**返回：**

一个 **GetRestoreSnapshotStateResp** 对象，包含恢复任务状态、进度、原因、时间信息和 Collection 元数据。

- `getJobInfo()` (*[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)*)

    恢复任务信息。有关其 getter，请参见 [RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)。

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
import io.milvus.v2.service.snapshot.request.GetRestoreSnapshotStateReq;
import io.milvus.v2.service.snapshot.request.RestoreSnapshotReq;
import io.milvus.v2.service.snapshot.response.GetRestoreSnapshotStateResp;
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


// 3. Create a snapshot and restore it to get a restore job ID
client.createSnapshot(CreateSnapshotReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .snapshotName("book_chunks_backup")
    .build());
RestoreSnapshotResp restoreResp = client.restoreSnapshot(RestoreSnapshotReq.builder()
    .snapshotName("book_chunks_backup")
    .sourceCollectionName("book_chunks")
    .targetCollectionName("book_chunks_restored")
    .sourceDbName("default")
    .targetDbName("default")
    .build());

// 4. Get the state of the restore job
GetRestoreSnapshotStateReq request = GetRestoreSnapshotStateReq.builder()
    .jobId(restoreResp.getJobId())
    .build();

GetRestoreSnapshotStateResp response = client.getRestoreSnapshotState(request);
```
