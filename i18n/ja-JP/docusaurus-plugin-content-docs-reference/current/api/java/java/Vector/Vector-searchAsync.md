---
title: "searchAsync() | Java"
slug: /java/java/Vector-searchAsync
sidebar_label: "searchAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ベクトル検索を非同期で実行し、future を返します。 | Java"
type: docx
token: DONndM4QbouPN1xdGujcWedRnXb
sidebar_position: 17
keywords: 
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - zilliz cloud
  - クラウド
  - searchAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchAsync()

ベクトル検索を非同期で実行し、future を返します。

```java
public CompletableFuture<SearchResp> searchAsync(SearchReq request)
```

このメソッドは、`search()` と同じリクエストパラメーターを使用しますが、`CompletableFuture<SearchResp>` を直ちに返します。返された future を使用して結果を受け取るか、操作が失敗した場合の例外完了を処理してください。

## リクエスト構文\{#request-syntax}

```java
CompletableFuture<SearchResp> future = client.searchAsync(SearchReq.builder()
    .collectionName(String collectionName)
    .data(List<BaseVector> data)
    .annsField(String annsField)
    .limit(long limit)
    .build());
```

`SearchReq` のビルダーメソッドの完全なリストについては、[search()](./Vector-search) を参照してください。

**戻り値の型：**

*CompletableFuture\<SearchResp\>*

**戻り値：**

検索結果、再現率、コスト、スキャンされたバイト数、キャッシュヒット率、および集計バケットを含む **SearchResp** オブジェクトで完了する future です。操作が失敗した場合は、例外で完了します。**SearchResp** オブジェクトは、次のゲッターを公開します（リクエストでバケット集計を使用した場合、クエリごとの結果には [AggregationBucket](./Vector-AggregationBucket) のエントリが含まれます）。

- `getSearchResults()` (*List\<List\<SearchResult\>\>*)

    検索結果です。クエリベクトルごとに 1つのリストになります。各 **SearchResult** には、次のゲッターがあります。

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        結果の出力フィールド名と値です。

    - `getScore()` (*Float*)

        結果の類似度スコアです。

    - `getId()` (*Object*)

        結果のプライマリキー値です。

    - `getPrimaryKey()` (*String*)

        プライマリキーフィールドの名前です。

    - `getHighlightResults()` (*Map&lt;String, HighlightResult&gt;*)

        フィールド名をキーとするハイライト結果です。各 **HighlightResult** には、`getFieldName()` (*String*)、`getFragments()` (*List&lt;String&gt;*)、および `getScores()` (*List&lt;Float&gt;*) があります。

    - `getHighlightResult(String fieldName)` (*HighlightResult*)

        指定したフィールドのハイライト結果です。存在しない場合は `null` です。

    - `getElementOffset()` (*Long*)

        構造体配列の要素クエリで一致した要素のオフセットです。通常のクエリの場合は `null` です。

- `getSessionTs()` (*long*)

    検索に使用されるセッションタイムスタンプです。

- `getRecalls()` (*List\<Float\>*)

    検索の再現率値です。クエリベクトルごとに 1つです。

- `getCost()` (*Long*)

    ミリ秒単位の検索操作の時間コストです。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンされたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    検索中にスキャンされた合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    検索のキャッシュヒット率です。

- `getAggregationBuckets()` (*List\<List\<AggregationBucket\>\>*)

    集計バケットです。クエリベクトルごとに 1つのリストになります。詳細は、[AggregationBucket](./Vector-AggregationBucket) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行が失敗した場合に、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Collections;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with an "id" field and a "vector" field with dimension 3
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(3).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f}));
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// Strong consistency ensures the newly inserted rows are visible to this search.
CompletableFuture<SearchResp> future = client.searchAsync(SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f})))
        .annsField("vector")
        .limit(10)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
SearchResp response = future.get();
```
