---
title: "hybridSearch() | Java"
slug: /java/java/Vector-hybridSearch
sidebar_label: "hybridSearch()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションに対してマルチベクトル検索を実行し、再ランキング後の検索結果を返します。 | Java"
type: docx
token: R1NDdFPnVo4wTuxvHjFcozc8nMa
sidebar_position: 3
keywords: 
  - Faiss
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - zilliz
  - zilliz cloud
  - クラウド
  - hybridSearch()
  - javaV230
displayed_sidebar: javaSidebar

---

# hybridSearch()

この操作は、コレクションに対してマルチベクトル検索を実行し、再ランキング後の検索結果を返します。

```java
public SearchResp hybridSearch(HybridSearchReq request)
```

## リクエスト構文\{#request-syntax}

```java
hybridSearch(HybridSearchReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .searchRequests(List<AnnSearchReq> searchRequests)
    .topK(int topK)
    .limit(long limit)
    .outFields(List<String> outFields)
    .offset(long offset)
    .roundDecimal(int roundDecimal)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .groupByFieldName(String groupByFieldName)
    .groupSize(Integer groupSize)
    .strictGroupSize(Boolean strictGroupSize)
    .functionScore(FunctionScore functionScore)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合、現在のデータベースがデフォルトになります。

- `clusterId(String clusterId)`

    **非推奨。** クエリ対象のクラスターの ID です。グローバルクラスターのデプロイに適用されます。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    対象とするパーティション名のリストです。

- `searchRequests(List<AnnSearchReq> searchRequests)`

    ハイブリッド検索用の AnnSearchReq オブジェクトのリストです。

- `topK(int topK)`

    **非推奨。** 返す上位結果の数です。

- `limit(long limit)`

    返す結果の最大数です。

- `outFields(List<String> outFields)`

    出力に含めるフィールド名のリストです。

- `offset(long offset)`

    返す前にスキップする結果数です。

- `roundDecimal(int roundDecimal)`

    distance/score の丸めに使用する小数点以下の桁数です。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    この操作の一貫性レベルです。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `groupByFieldName(String groupByFieldName)`

    検索結果をグループ化するフィールド名です。

- `groupSize(Integer groupSize)`

    グループごとに返す結果数です。

- `strictGroupSize(Boolean strictGroupSize)`

    グループサイズを厳密に適用するかどうかを指定します。

- `functionScore(FunctionScore functionScore)`

    カスタムスコアリング用の FunctionScore オブジェクトです。[FunctionScore](./FunctionScore-FunctionScore) を参照してください。

- `ranker(CreateCollectionReq.Function ranker)`

    **非推奨。** 検索結果に適用する単一の再ランキング関数です。`functionScore()` を推奨します。[Function](./Function-Function) を参照してください。

- `rlsPrincipal(String rlsPrincipal)`

    ハイブリッド検索の実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストに必要です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    ハイブリッド検索で行レベルセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*SearchResp*

**戻り値：**

検索結果、再現率、コスト、スキャンされたバイト数、キャッシュヒット率、および集計バケットを含む **SearchResp** オブジェクトです。[AggregationBucket](./Vector-AggregationBucket) を参照してください。

- `getSearchResults()` (*List\<List\<SearchResult\>\>*)

    検索結果です。クエリベクトルごとに 1 つのリストになります。各 **SearchResult** には、次のゲッターがあります。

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

    検索の再現率値です。クエリベクトルごとに 1 つです。

- `getCost()` (*Long*)

    ミリ秒単位の検索操作の時間コストです。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンされたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    検索中にスキャンされた合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    検索のキャッシュヒット率です。

- `getAggregationBuckets()` (*List\<List\<AggregationBucket\>\>*)

    集計バケットです。クエリベクトルごとに 1 つのリストになります。詳細は、[AggregationBucket](./Vector-AggregationBucket) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.AnnSearchReq;
import io.milvus.v2.service.vector.request.HybridSearchReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.ranker.WeightedRanker;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.service.vector.request.data.BaseVector;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.request.data.BinaryVec;
import io.milvus.v2.service.vector.request.data.SparseFloatVec;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with float, binary, and sparse vector fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("float_vector").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("binary_vector").dataType(DataType.BinaryVector).dimension(32).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
List<IndexParam> indexParams = Arrays.asList(
        IndexParam.builder().fieldName("float_vector").metricType(IndexParam.MetricType.COSINE).build(),
        IndexParam.builder().fieldName("binary_vector").metricType(IndexParam.MetricType.HAMMING).build(),
        IndexParam.builder().fieldName("sparse_vector").metricType(IndexParam.MetricType.IP).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(indexParams)
        .build());

// 3. Insert a row and load the collection
JsonObject row = new JsonObject();
row.addProperty("id", 1L);
row.add("float_vector", new Gson().toJsonTree(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
row.add("binary_vector", new Gson().toJsonTree(new int[]{1, 2, 3, 4}));
JsonObject sparse = new JsonObject();
sparse.addProperty("1", 0.2);
sparse.addProperty("2", 0.8);
row.add("sparse_vector", sparse);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Build ANN search requests for the multiple vector fields
List<BaseVector> floatVectors = Collections.singletonList(new FloatVec(new float[]{0.1f, 0.2f, 0.3f, 0.4f}));
List<BaseVector> binaryVectors = Collections.singletonList(new BinaryVec(new byte[]{1, 2, 3, 4}));
List<BaseVector> sparseVectors = Collections.singletonList(new SparseFloatVec(new TreeMap<Long, Float>() {{
    put(1L, 0.2f);
}}));

List<AnnSearchReq> searchRequests = new ArrayList<>();
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("float_vector")
        .vectors(floatVectors)
        .params("{\"nprobe\": 10}")
        .limit(10)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("binary_vector")
        .vectors(binaryVectors)
        .limit(50)
        .build());
searchRequests.add(AnnSearchReq.builder()
        .vectorFieldName("sparse_vector")
        .vectors(sparseVectors)
        .limit(100)
        .build());

// 5. Hybrid search with WeightedRanker via FunctionScore
// Strong consistency ensures the newly inserted rows are visible to this hybridSearch.
SearchResp searchResp = client.hybridSearch(HybridSearchReq.builder()
        .collectionName("my_collection")
        .searchRequests(searchRequests)
        .functionScore(FunctionScore.builder()
                .addFunction(WeightedRanker.builder()
                        .weights(Arrays.asList(0.2f, 0.5f, 0.6f))
                .build()))
        .limit(5)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}
```
