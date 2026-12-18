---
title: "restoreSnapshot() | Java"
slug: /java/java/Snapshots-restoreSnapshot
sidebar_label: "restoreSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スナップショットをターゲットコレクションに復元する非同期ジョブを開始します。 | Java"
type: docx
token: SF5wdcArioRIsxxVzNjcgIhJnrc
sidebar_position: 8
keywords: 
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画の類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - restoreSnapshot()
  - javaV230
displayed_sidebar: javaSidebar

---

# restoreSnapshot()

この操作は、スナップショットをターゲットコレクションに復元する非同期ジョブを開始します。

```java
public RestoreSnapshotResp restoreSnapshot(RestoreSnapshotReq request)
```

## リクエスト構文\{#request-syntax}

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

**ビルダーメソッド：**

- `snapshotName(String snapshotName)`

    スナップショットの名前です。

- `sourceCollectionName(String sourceCollectionName)`

    スナップショットの作成元コレクションの名前です。

- `targetCollectionName(String targetCollectionName)`

    スナップショットの復元先となるコレクションの名前です。

- `sourceDbName(String sourceDbName)`

    ソースコレクションを含むデータベースです。省略した場合、現在のデータベースが使用されます。

- `targetDbName(String targetDbName)`

    復元されたコレクションを作成するデータベースです。省略した場合、現在のデータベースが使用されます。

**戻り値の型：**

*RestoreSnapshotResp*

**戻り値：**

スナップショット復元ジョブの ID を含む **RestoreSnapshotResp** オブジェクトです。

- `getJobId()` (*Long*)

    復元ジョブの ID です。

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
