---
title: "hybridSearchAsync() | Java"
slug: /java/java/Vector-hybridSearchAsync
sidebar_label: "hybridSearchAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ランカーを使用したマルチベクトル類似度検索を非同期で実行し、future を返します。 | Java"
type: docx
token: BqO8dsvRBoAZ5Mxgqhscqattnzh
sidebar_position: 15
keywords: 
  - ANNS
  - ベクトル検索
  - kNN アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - hybridSearchAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# hybridSearchAsync()

ランカーを使用したマルチベクトル類似度検索を非同期で実行し、future を返します。

```java
public CompletableFuture<SearchResp> hybridSearchAsync(HybridSearchReq request)
```

このメソッドは、`hybridSearch()` と同じリクエストパラメーターを使用しますが、`CompletableFuture<SearchResp>` を直ちに返します。返された future を使用して結果を受け取るか、操作が失敗した場合の例外完了を処理してください。

## リクエスト構文\{#request-syntax}

```java
CompletableFuture<SearchResp> future = client.hybridSearchAsync(HybridSearchReq.builder()
    .collectionName(String collectionName)
    .searchRequests(List<AnnSearchReq> searchRequests)
    .ranker(FunctionScore ranker)
    .limit(long limit)
    .build());
```

`HybridSearchReq` のビルダーメソッドの完全なリストについては、[hybridSearch()](./Vector-hybridSearch) を参照してください。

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
import io.milvus.v2.service.vector.request.HybridSearchReq;
import io.milvus.v2.service.vector.request.AnnSearchReq;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;
import java.util.concurrent.CompletableFuture;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with dense and sparse vector fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("dense_vector").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Arrays.asList(
                IndexParam.builder().fieldName("dense_vector").metricType(IndexParam.MetricType.COSINE).build(),
                IndexParam.builder().fieldName("sparse_vector").metricType(IndexParam.MetricType.IP).build()))
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("dense_vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
JsonObject sparse = new JsonObject();
sparse.addProperty("1", 0.2);
sparse.addProperty("2", 0.8);
row.add("sparse_vector", sparse);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Run a hybrid search asynchronously
List<BaseVector> queryVector = Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
List<BaseVector> sparseVector = Collections.singletonList(new SparseFloatVec(new TreeMap<Long, Float>() {{
    put(1L, 0.2f);
}}));

// Strong consistency ensures the newly inserted rows are visible to this hybridSearch.
CompletableFuture<SearchResp> future = client.hybridSearchAsync(HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(Arrays.asList(
                AnnSearchReq.builder()
                        .vectorFieldName("dense_vector")
                        .vectors(queryVector)
                        .limit(10)

    .consistencyLevel(ConsistencyLevel.STRONG).build(),
                AnnSearchReq.builder()
                        .vectorFieldName("sparse_vector")
                        .vectors(sparseVector)
                        .limit(10)
                        .build()))
        .limit(5)
        .build());
SearchResp response = future.get();
```
