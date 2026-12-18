---
title: "search() | Java"
slug: /java/java/Vector-search
sidebar_label: "search()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "オプションの結果順序付け、集計リクエストとバケット、実行メトリクスを備えたベクトル検索を実行します。 | Java"
type: docx
token: ANw4d8gGEo46B4xxde3cC0xqndf
sidebar_position: 7
keywords: 
  - 字句検索
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - search()
  - javaV230
displayed_sidebar: javaSidebar

---

# search()

オプションの結果順序付け、集計リクエストとバケット、実行メトリクスを備えたベクトル検索を実行します。

```java
public SearchResp search(SearchReq request)
```

## リクエスト構文\{#request-syntax}

```java
// include-start milvus
SearchReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionNames(partitionNames)
    .annsField(annsField)
    .topK(topK)
    .filter(filter)
    .outputFields(outputFields)
    .data(data)
    .ids(ids)
    .offset(offset)
    .limit(limit)
    .roundDecimal(roundDecimal)
    .searchParams(searchParams)
    .guaranteeTimestamp(guaranteeTimestamp)
    .gracefulTime(gracefulTime)
    .consistencyLevel(consistencyLevel)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .groupByFieldName(groupByFieldName)
    .groupSize(groupSize)
    .strictGroupSize(strictGroupSize)
    .functionScore(functionScore)
    .functionChains(functionChains)
    .filterTemplateValues(filterTemplateValues)
    .highlighter(highlighter)
    .searchAggregation(searchAggregation)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
// include-start zilliz
SearchReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .clusterId(clusterId)
    .partitionNames(partitionNames)
    .annsField(annsField)
    .topK(topK)
    .filter(filter)
    .outputFields(outputFields)
    .data(data)
    .ids(ids)
    .offset(offset)
    .limit(limit)
    .roundDecimal(roundDecimal)
    .searchParams(searchParams)
    .guaranteeTimestamp(guaranteeTimestamp)
    .gracefulTime(gracefulTime)
    .consistencyLevel(consistencyLevel)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .groupByFieldName(groupByFieldName)
    .groupSize(groupSize)
    .strictGroupSize(strictGroupSize)
    .functionScore(functionScore)
    .functionChains(functionChains)
    .filterTemplateValues(filterTemplateValues)
    .highlighter(highlighter)
    .searchAggregation(searchAggregation)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。省略した場合は、現在のデータベースがデフォルトになります。

- `clusterId(String clusterId)`

    **非推奨です。** 検索対象のクラスターの ID です。グローバルクラスターデプロイメントに適用されます。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    検索対象のパーティションです。

- `annsField(String annsField)`

    近似最近傍検索に使用するベクトルフィールドです。

- `metricType(IndexParam.MetricType metricType)`

    ベクトル類似度を測定するために使用するメトリックタイプです。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `topK(int topK)`

    **非推奨です。** サーバーに要求する最近傍候補の数です。

- `filter(String filter)`

    スカラーフィルター式です。

- `outputFields(List<String> outputFields)`

    各一致結果に含まれるエンティティフィールドです。

- `data(List<BaseVector> data)`

    クエリベクトルです。ids とは併用できません。

- `ids(List<Object> ids)`

    保存されたベクトルをクエリベクトルとして使用するプライマリキーです。data とは併用できません。

- `offset(long offset)`

    スキップする一致結果の数です。

- `limit(long limit)`

    各クエリで返される一致結果の最大数です。

- `roundDecimal(int roundDecimal)`

    スコアの丸めに使用する小数点以下の桁数です。

- `searchParams(Map<String, Object> searchParams)`

    インデックス固有の検索パラメーターです。

- `guaranteeTimestamp(long guaranteeTimestamp)`

    非推奨の保証タイムスタンプです。

- `gracefulTime(Long gracefulTime)`

    非推奨のグレースフル整合性ウィンドウです。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    検索の整合性レベルです。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `ignoreGrowing(boolean ignoreGrowing)`

    増加中のセグメントを無視するかどうかです。

- `timezone(String timezone)`

    時間表現を解釈するために使用するタイムゾーンです。

- `orderByFields(List<OrderByField> orderByFields)`

    検索結果を並べ替えるために使用するスカラーフィールドと方向です。

- `groupByFieldName(String groupByFieldName)`

    一致するエンティティをグループ化するために使用するフィールドです。

- `groupSize(Integer groupSize)`

    グループごとに返されるエンティティの最大数です。

- `strictGroupSize(Boolean strictGroupSize)`

    返されるすべてのグループに groupSize 個のエンティティが含まれている必要があるかどうかです。

- `functionScore(FunctionScore functionScore)`

    検索結果に適用されるスコアリング関数です。詳細は、[FunctionScore](./FunctionScore-FunctionScore) を参照してください。

- `ranker(CreateCollectionReq.Function ranker)`

    検索結果に適用される単一のリランク関数です。`functionScore()` または `functionChains()` とは併用できません。詳細は、[Function](./Function-Function) を参照してください。

- `functionChains(List<FunctionChain> functionChains)`

    検索結果を後処理するために適用される関数チェーンです。関数チェーンとリランク（`ranker()`/`functionScore()`）は併用できません。詳細は、[FunctionChain](./FunctionChain-FunctionChain) を参照してください。

- `addFunctionChain(FunctionChain functionChain)`

    検索リクエストに1つの関数チェーンを追加します。関数チェーンとリランク（`ranker()`/`functionScore()`）は併用できません。詳細は、[FunctionChain](./FunctionChain-FunctionChain) を参照してください。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    フィルター式のプレースホルダーに置き換えられる値です。

- `highlighter(Highlighter highlighter)`

    返されるフィールドのテキストハイライト設定です。詳細は、[Highlighter](./Highlighter-Highlighter) を参照してください。

- `searchAggregation(SearchAggregation searchAggregation)`

    集計フィールド、メトリクス、順序付け、トップヒット、ネストされた集計の構成です。詳細は、[SearchAggregation](./Vector-SearchAggregation) を参照してください。

- `rlsPrincipal(String rlsPrincipal)`

    検索を実行する行レベルセキュリティ（RLS）プリンシパルの名前です。RLS が有効なコレクションに対するリクエストでは、`skipRls` が設定されていない限り必須です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    検索が行レベルセキュリティを明示的にバイパスするかどうかです。デフォルト値は `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*SearchResp*

**戻り値：**

検索結果、再現率、コスト、スキャンしたバイト数、キャッシュヒット率、集計バケットを含む **SearchResp** オブジェクトです。詳細は、[AggregationBucket](./Vector-AggregationBucket) を参照してください。

- `getSearchResults()` (*List\<List\<SearchResult\>\>*)

    検索結果です。クエリベクトルごとに1つのリストがあります。各 **SearchResult** には、次の getter があります：

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        結果の出力フィールド名と値です。

    - `getScore()` (*Float*)

        結果の類似度スコアです。

    - `getId()` (*Object*)

        結果のプライマリキー値です。

    - `getPrimaryKey()` (*String*)

        プライマリキーフィールドの名前です。

    - `getHighlightResults()` (*Map&lt;String, HighlightResult&gt;*)

        フィールド名をキーとするハイライト結果です。各 **HighlightResult** には、`getFieldName()`（*String*）、`getFragments()`（*List&lt;String&gt;*）、`getScores()`（*List&lt;Float&gt;*）があります。

    - `getHighlightResult(String fieldName)` (*HighlightResult*)

        指定されたフィールドのハイライト結果です。存在しない場合は `null` です。

    - `getElementOffset()` (*Long*)

        構造体配列の要素クエリで一致した要素のオフセットです。通常のクエリでは `null` です。

- `getSessionTs()` (*long*)

    検索に使用されるセッションタイムスタンプです。

- `getRecalls()` (*List\<Float\>*)

    検索の再現率値です。クエリベクトルごとに1つずつです。

- `getCost()` (*Long*)

    検索操作の時間コスト（ミリ秒）です。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンしたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    検索中にスキャンした合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    検索のキャッシュヒット率です。

- `getAggregationBuckets()` (*List\<List\<AggregationBucket\>\>*)

    集計バケットです。クエリベクトルごとに1つのリストがあります。詳細は、[AggregationBucket](./Vector-AggregationBucket) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合に発生します。正確な失敗理由は、例外メッセージを確認してください。

## 例\{#example}

```java
import io.milvus.common.clientenum.FunctionType;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchReq;
import io.milvus.v2.service.vector.request.FunctionScore;
import io.milvus.v2.service.vector.request.data.EmbeddedText;
import io.milvus.v2.service.vector.request.ranker.DecayRanker;
import io.milvus.v2.service.vector.response.SearchResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "text" field, a BM25 output field "sparse_vector",
// and "birth_year"/"lifespan" fields used for reranking
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("text").dataType(DataType.VarChar).maxLength(512).enableAnalyzer(Boolean.TRUE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("sparse_vector").dataType(DataType.SparseFloatVector).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("birth_year").dataType(DataType.Int64).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("lifespan").dataType(DataType.Int64).build());
collectionSchema.addFunction(CreateCollectionReq.Function.builder()
        .functionType(FunctionType.BM25)
        .name("text_bm25")
        .inputFieldNames(Collections.singletonList("text"))
        .outputFieldNames(Collections.singletonList("sparse_vector"))
        .build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("sparse_vector")
        .metricType(IndexParam.MetricType.BM25)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
JsonObject row1 = new JsonObject();
row1.addProperty("id", 1L);
row1.addProperty("text", "Albert Darwin was born in 1809 and died in 1882");
row1.addProperty("birth_year", 1809L);
row1.addProperty("lifespan", 73L);
rows.add(row1);
JsonObject row2 = new JsonObject();
row2.addProperty("id", 2L);
row2.addProperty("text", "Artificial intelligence was founded as an academic discipline in 1956");
row2.addProperty("birth_year", 1956L);
row2.addProperty("lifespan", 0L);
rows.add(row2);
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Build a DecayRanker to rerank results by field value proximity
DecayRanker decay = DecayRanker.builder()
        .name("birth_year_decay")
        .inputFieldNames(Collections.singletonList("birth_year"))
        .function("linear")
        .origin(1900)
        .scale(50)
        .offset(0)
        .decay(0.1)
        .build();

// Strong consistency ensures the newly inserted rows are visible to this search.
// 5. Search with FunctionScore for reranking
SearchResp searchResp = client.search(SearchReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(new EmbeddedText("Albert Darwin")))
        .limit(100)
        .outputFields(Arrays.asList("birth_year", "lifespan"))
        .functionScore(FunctionScore.builder()
        .addFunction(decay)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build())
        .build());

List<List<SearchResp.SearchResult>> searchResults = searchResp.getSearchResults();
for (List<SearchResp.SearchResult> results : searchResults) {
    for (SearchResp.SearchResult result : results) {
        System.out.println(result);
    }
}
```
