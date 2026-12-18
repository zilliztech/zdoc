---
title: "pinSnapshotData() | Java"
slug: /java/java/Snapshots-pinSnapshotData
sidebar_label: "pinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コピーまたは検査の実行中にスナップショットデータがガベージコレクションされないよう、限られた期間そのデータをピン留めします。 | Java"
type: docx
token: BBYgdwIV5onkWxxowAhcCl5rnzc
sidebar_position: 7
keywords: 
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - zilliz
  - zilliz cloud
  - クラウド
  - pinSnapshotData()
  - javaV230
displayed_sidebar: javaSidebar

---

# pinSnapshotData()

この操作では、コピーまたは検査の実行中にスナップショットデータがガベージコレクションされないよう、限られた期間そのデータをピン留めします。

```java
public PinSnapshotDataResp pinSnapshotData(PinSnapshotDataReq request)
```

## リクエスト構文\{#request-syntax}

```java
pinSnapshotData(PinSnapshotDataReq.builder()
    .snapshotName(String snapshotName)
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .ttlSeconds(Long ttlSeconds)
    .build()
)
```

**ビルダーメソッド：**

- `snapshotName(String snapshotName)`

    スナップショットの名前です。

- `databaseName(String databaseName)`

    コレクションを含むデータベースの名前です。省略した場合は、現在のデータベースが使用されます。

- `collectionName(String collectionName)`

    スナップショット操作に関連付けられたコレクションの名前です。

- `ttlSeconds(Long ttlSeconds)`

    スナップショットデータのピン留めの有効期間（秒）です。サーバーのデフォルト動作を使用するには、`0L` を指定します。

**戻り値の型：**

*PinSnapshotDataResp*

**戻り値：**

ピン留めされたスナップショットデータのピン ID を含む **PinSnapshotDataResp** オブジェクトです。

- `getPinId()`（*Long*）

    ピンの ID です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、必須パラメーターが欠落している場合、数値パラメーターが範囲外の場合、またはサーバーがこの操作に対してエラーを返した場合にスローされます。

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
import io.milvus.v2.service.snapshot.request.PinSnapshotDataReq;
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

// 4. Pin the snapshot data
PinSnapshotDataReq request = PinSnapshotDataReq.builder()
    .snapshotName("book_chunks_backup")
    .databaseName("default")
    .collectionName("book_chunks")
    .ttlSeconds(3600L)
    .build();

PinSnapshotDataResp response = client.pinSnapshotData(request);

// 5. Unpin the snapshot data so it can be dropped later
client.unpinSnapshotData(io.milvus.v2.service.snapshot.request.UnpinSnapshotDataReq.builder()
    .pinId(response.getPinId())
    .build());
```
