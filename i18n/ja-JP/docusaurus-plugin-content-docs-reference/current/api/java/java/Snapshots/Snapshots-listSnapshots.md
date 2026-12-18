---
title: "listSnapshots() | Java"
slug: /java/java/Snapshots-listSnapshots
sidebar_label: "listSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、必要に応じてデータベースおよびコレクションを対象に、スナップショットを一覧表示します。 | Java"
type: docx
token: ZhiOdVH0uoMI0axpcYMcfhQXnkf
sidebar_position: 6
keywords: 
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - listSnapshots()
  - javaV230
displayed_sidebar: javaSidebar

---

# listSnapshots()

この操作は、必要に応じてデータベースおよびコレクションを対象に、スナップショットを一覧表示します。

```java
public ListSnapshotsResp listSnapshots(ListSnapshotsReq request)
```

## リクエスト構文\{#request-syntax}

```java
listSnapshots(ListSnapshotsReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    コレクションを含むデータベースの名前です。省略した場合は、現在のデータベースが使用されます。

- `collectionName(String collectionName)`

    スナップショット操作に関連付けられたコレクションの名前です。

**戻り値の型：**

*ListSnapshotsResp*

**戻り値：**

リクエストフィルターに一致するスナップショット名と、サーバーが提供する場合は軽量なスナップショットサマリーを含む **ListSnapshotsResp** オブジェクトです。

- `getSnapshots()` (*List\<String\>*)

    リクエストフィルターに一致するスナップショットの名前です。

- `getSnapshotSummaries()` (*List\<SnapshotSummaryInfo\>*)

    サーバーから提供された順序で並ぶ軽量なスナップショットサマリーです（`createTs` の降順、次に `name` の昇順）。各 **SnapshotSummaryInfo** には、次のゲッターがあります。

    - `getName()` (*String*)

        スナップショットの名前です。

    - `getCreateTs()` (*Long*)

        スナップショットの Milvus ハイブリッド作成タイムスタンプであり、`describeSnapshot()` が返す値と一致します。

    - `getDescription()` (*String*)

        スナップショットの説明です。

    - `getCreateUtcTs()` (*Long*)

        `createTs` から抽出された、ミリ秒単位の物理 Unix 時間（WAL 境界時刻であり、スナップショットの完了時刻ではありません）です。`0` は、不明またはサーバーでサポートされていないことを意味します。

    スナップショット名のみを返す古いサーバーに接続している場合、このリストは空です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、必須パラメーターが不足している場合、数値パラメーターが範囲外の場合、またはこの操作でサーバーがエラーを返した場合にスローされます。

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
import io.milvus.v2.service.snapshot.request.ListSnapshotsReq;
import io.milvus.v2.service.snapshot.response.ListSnapshotsResp;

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

// 4. List the snapshots of the collection
ListSnapshotsReq request = ListSnapshotsReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .build();

ListSnapshotsResp response = client.listSnapshots(request);
```
