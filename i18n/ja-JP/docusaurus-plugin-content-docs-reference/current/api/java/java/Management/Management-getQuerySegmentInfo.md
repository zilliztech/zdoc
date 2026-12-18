---
title: "getQuerySegmentInfo() | Java"
slug: /java/java/Management-getQuerySegmentInfo
sidebar_label: "getQuerySegmentInfo()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、クエリノードからコレクションの永続セグメントに関する情報（エンティティ数を含む）を取得します。 | Java"
type: docx
token: QuXrdxjjro2u25xZChncXfBunlO
sidebar_position: 21
keywords: 
  - ベクトルデータベース比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 安価なベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - getQuerySegmentInfo()
  - javaV230
displayed_sidebar: javaSidebar

---

# getQuerySegmentInfo()

この操作は、クエリノードからコレクションの永続セグメントに関する情報を取得します。これにはエンティティ数が含まれます。

```java
public GetQuerySegmentInfoResp getQuerySegmentInfo(GetQuerySegmentInfoReq request)
```

## リクエスト構文\{#request-syntax}

```java
getQuerySegmentInfo(GetQuerySegmentInfoReq.builder()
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

*GetQuerySegmentInfoResp*

**戻り値：**

指定したコレクション内の永続セグメントに関する詳細情報（各セグメントのエンティティ数を含む）を格納する **GetQuerySegmentInfoResp** オブジェクトです。このオブジェクトには、以下のパラメーターがあります。

- `getSegmentInfos()` (*List&lt;QuerySegmentInfo&gt;*)

    セグメントのリストです。各セグメントは **QuerySegmentInfo** オブジェクトで表され、以下のゲッターを公開しています。

    - `getCollectionName()` (*String*)

        現在のセグメントが属するコレクションの名前です。

    - `getSegmentID()` (*Long*)

        現在のセグメントの ID です。

    - `getCollectionID()` (*Long*)

        現在のセグメントが属するコレクションの ID です。

    - `getPartitionID()` (*Long*)

        現在のセグメントが属するパーティションの ID です。

    - `getMemSize()` (*Long*)

        現在のセグメントがメモリ上で使用するサイズです。

    - `getNumOfRows()` (*Long*)

        現在のセグメント内のエンティティ数です。

    - `getIndexName()` (*String*)

        現在のセグメントに関連するインデックスの名前です。

    - `getIndexID()` (*Long*)

        現在のセグメントに関連するインデックスの ID です。

    - `getState()` (*String*)

        現在のセグメントの状態です。有効な値は "Growing"、"Sealed"、"Flushed"、"Flushing"、"Dropped"、"Importing" です。

    - `getLevel()` (*String*)

        現在のセグメントの Compaction レベルです。有効な値は "Legacy"、"L0"、"L1"、"L2" です。

    - `getNodeIDs()` (*List&lt;Long&gt;*)

        クエリノード ID のリストです。

    - `getStorageVersion()` (*Long*)

        現在のセグメントのストレージバージョンです。

    - `getIsSorted()` (*Boolean*)

        現在のセグメント内のエンティティがソートされているかどうかを示します。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.utility.request.GetQuerySegmentInfoReq;
import io.milvus.v2.service.utility.response.GetQuerySegmentInfoResp;
import java.util.Collections;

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


// 3. Create an index and load the collection
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Get segment info
GetQuerySegmentInfoResp segInfoResp = client.getQuerySegmentInfo(GetQuerySegmentInfoReq.builder()
        .collectionName("test")
        .build());
```
