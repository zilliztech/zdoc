---
title: "dropSnapshot() | Java"
slug: /java/java/Snapshots-dropSnapshot
sidebar_label: "dropSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションからスナップショットを完全に削除します。 | Java"
type: docx
token: EeWldhw4AoT5WqxO8GgcSfjEnpb
sidebar_position: 3
keywords: 
  - ベクトル検索
  - 音声類似検索
  - エラスティックベクトルデータベース
  - Pinecone と Milvus
  - zilliz
  - zilliz cloud
  - クラウド
  - dropSnapshot()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropSnapshot()

この操作は、コレクションからスナップショットを完全に削除します。

```java
public void dropSnapshot(DropSnapshotReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropSnapshot(DropSnapshotReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .snapshotName(String snapshotName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    コレクションを含むデータベースの名前です。省略した場合は、現在のデータベースが使用されます。

- `collectionName(String collectionName)`

    スナップショット操作に関連するコレクションの名前です。

- `snapshotName(String snapshotName)`

    スナップショットの名前です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、必須パラメーターが不足している場合、数値パラメーターが範囲外の場合、またはサーバーがこの操作に対してエラーを返した場合に発生します。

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
import io.milvus.v2.service.snapshot.request.DropSnapshotReq;
import io.milvus.v2.service.snapshot.request.PinSnapshotDataReq;
import io.milvus.v2.service.snapshot.request.UnpinSnapshotDataReq;
import io.milvus.v2.service.snapshot.response.PinSnapshotDataResp;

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

// 4. Unpin the snapshot data if it is pinned (pinned snapshots cannot be dropped)
PinSnapshotDataResp pinResp = client.pinSnapshotData(PinSnapshotDataReq.builder()
    .snapshotName("book_chunks_backup")
    .databaseName("default")
    .collectionName("book_chunks")
    .ttlSeconds(3600L)
    .build());
client.unpinSnapshotData(UnpinSnapshotDataReq.builder()
    .pinId(pinResp.getPinId())
    .build());

// 5. Drop the snapshot
DropSnapshotReq request = DropSnapshotReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .snapshotName("book_chunks_backup")
    .build();

client.dropSnapshot(request);
```
