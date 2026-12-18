---
title: "getPersistentSegmentInfo() | Java"
slug: /java/java/Management-getPersistentSegmentInfo
sidebar_label: "getPersistentSegmentInfo()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、データノードからコレクションの永続セグメントに関する情報（エンティティ数を含む）を取得します。 | Java"
type: docx
token: Qg8wdRoRdoan3pxQnJLcOW5jnub
sidebar_position: 20
keywords: 
  - スパースベクトル
  - ベクトルの次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - クラウド
  - getPersistentSegmentInfo()
  - javaV230
displayed_sidebar: javaSidebar

---

# getPersistentSegmentInfo()

この操作では、データノードからコレクションの永続セグメントに関する情報（エンティティ数を含む）を取得します。

```java
public GetPersistentSegmentInfoResp getPersistentSegmentInfo(GetPersistentSegmentInfoReq request)
```

## リクエスト構文\{#request-syntax}

```java
getPersistentSegmentInfo(GetPersistentSegmentInfoReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションが属するデータベースの名前です。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

**戻り値の型：**

*GetPersistentSegmentInfoResp*

**戻り値：**

指定したコレクション内の永続化されたセグメントに関する詳細情報（各セグメントのエンティティ数を含む）を格納する **GetPersistentSegmentInfoResp** オブジェクトです。このオブジェクトには、次のパラメーターがあります。

- `getSegmentInfos()` (*List&lt;PersistentSegmentInfo&gt;*)

    セグメントのリストです。各セグメントは **PersistentSegmentInfo** オブジェクトで表され、このオブジェクトは次のゲッターを公開します。

    - `getSegmentID()` (*Long*)

        現在のセグメントの ID です。

    - `getCollectionID()` (*Long*)

        現在のセグメントが属するコレクションの ID です。

    - `getPartitionID()` (*Long*)

        現在のセグメントが属するパーティションの ID です。

    - `getCollectionName()` (*String*)

        現在のセグメントが属するコレクションの名前です。

    - `getNumOfRows()` (*Long*)

        現在のセグメント内のエンティティ数です。

    - `getState()` (*String*)

        現在のセグメントの状態です。指定可能な値は、"Growing"、"Sealed"、"Flushed"、"Flushing"、"Dropped"、"Importing" です。

    - `getLevel()` (*String*)

        現在のセグメントの Compaction レベルです。指定可能な値は、"Legacy"、"L0"、"L1"、"L2" です。

    - `getStorageVersion()` (*Long*)

        現在のセグメントのストレージバージョンです。

    - `getIsSorted()` (*Boolean*)

        現在のセグメント内のエンティティがソートされているかどうかを示します。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.GetPersistentSegmentInfoReq;
import io.milvus.v2.service.utility.response.GetPersistentSegmentInfoResp;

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


// 3. Get segment info
GetPersistentSegmentInfoResp segInfoResp = client.getPersistentSegmentInfo(GetPersistentSegmentInfoReq.builder()
        .collectionName("test")
        .build());
```
