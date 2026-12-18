---
title: "getCollectionStats() | Java"
slug: /java/java/Collections-getCollectionStats
sidebar_label: "getCollectionStats()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、エンティティ数に加えて、コレクションの完全な統計マップを返します。 | Java"
type: docx
token: RSNDdgCQ2oRIMWxeVafcNf8LnAc
sidebar_position: 15
keywords: 
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - Chroma ベクトルデータベース
  - NLP 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getCollectionStats()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCollectionStats()

エンティティ数に加えて、コレクションの完全な統計マップを返します。

```java
public GetCollectionStatsResp getCollectionStats(GetCollectionStatsReq request)
```

## リクエスト構文\{#request-syntax}

```java
GetCollectionStatsReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .build();
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。省略すると、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

**戻り値の型：**

*GetCollectionStatsResp*

**戻り値：**

`numOfEntities` と Milvus から返される完全な統計マップを含む **GetCollectionStatsResp** オブジェクトです。

- `getNumOfEntities()` (*Long*)

    コレクション内のエンティティ数です。

- `getStats()` (*Map&lt;String, String&gt;*)

    Milvus から返される完全な統計マップです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。正確な失敗理由については、例外メッセージを確認してください。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.GetCollectionStatsReq;
import io.milvus.v2.service.collection.response.GetCollectionStatsResp;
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
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Get collection stats
GetCollectionStatsReq getCollectionStatsReq = GetCollectionStatsReq.builder()
        .collectionName("test")
        .build();
GetCollectionStatsResp getCollectionStatsResp = client.getCollectionStats(getCollectionStatsReq);
```
