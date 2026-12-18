---
title: "getRestoreSnapshotState() | Java"
slug: /java/java/Snapshots-getRestoreSnapshotState
sidebar_label: "getRestoreSnapshotState()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スナップショット復元ジョブの状態と進捗を取得します。 | Java"
type: docx
token: KXdUdGpt7oD3dkxHZcfcIAQBnNg
sidebar_position: 4
keywords: 
  - 画像検索
  - LLMs
  - 機械学習
  - RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - getRestoreSnapshotState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getRestoreSnapshotState()

この操作は、スナップショット復元ジョブの状態と進捗を取得します。

```java
public GetRestoreSnapshotStateResp getRestoreSnapshotState(GetRestoreSnapshotStateReq request)
```

## リクエスト構文\{#request-syntax}

```java
getRestoreSnapshotState(GetRestoreSnapshotStateReq.builder()
    .jobId(Long jobId)
    .build()
)
```

**ビルダーメソッド：**

- `jobId(Long jobId)`

    `restoreSnapshot()` によって返されるスナップショット復元ジョブの ID です。

**戻り値の型：**

*GetRestoreSnapshotStateResp*

**戻り値：**

復元ジョブの状態、進捗、理由、タイミング、およびコレクションメタデータを含む **GetRestoreSnapshotStateResp** オブジェクトです。

- `getJobInfo()` (*[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo)*)

    復元ジョブの情報です。ゲッターについては、[RestoreSnapshotJobInfo](./Snapshots-RestoreSnapshotJobInfo) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、必須パラメーターが欠落している場合、数値パラメーターが範囲外である場合、またはサーバーがこの操作に対してエラーを返した場合にスローされます。

## 例\{#example}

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
