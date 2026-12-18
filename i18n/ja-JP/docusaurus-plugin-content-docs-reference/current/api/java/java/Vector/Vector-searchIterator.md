---
title: "searchIterator() | Java"
slug: /java/java/Vector-searchIterator
sidebar_label: "searchIterator()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、検索結果を反復処理する検索イテレーターを返します。 | Java"
type: docx
token: X7Ybdk6yRoVRPZxeHklct1i2n8c
sidebar_position: 8
keywords: 
  - LLM 評価
  - スパースとデンス
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - zilliz
  - zilliz cloud
  - クラウド
  - searchIterator()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchIterator()

このメソッドは、検索結果を反復処理する検索イテレーターを返します。

```java
public SearchIterator searchIterator(SearchIteratorReq request)
```

## リクエスト構文\{#request-syntax}

```java
searchIterator(SearchIteratorReq.builder()
searchIterator(SearchIteratorReq.builder()
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .vectorFieldName(String vectorFieldName)
    .metricType(IndexParam.MetricType metricType)
    .topK(int topK)
    .limit(long limit)
    .expr(String expr)
    .outputFields(List<String> outputFields)
    .vectors(List<BaseVector> vectors)
    .roundDecimal(int roundDecimal)
    .params(String params)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .ignoreGrowing(boolean ignoreGrowing)
    .groupByFieldName(String groupByFieldName)
    .batchSize(long batchSize)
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

    対象コレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    対象とするパーティション名のリストです。

- `vectorFieldName(String vectorFieldName)`

    ベクトルフィールドの名前です。

- `metricType(IndexParam.MetricType metricType)`

    ベクトル類似度を測定するために使用するメトリクスタイプです。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `topK(int topK)`

    **非推奨。** 返す上位結果の数です。

- `limit(long limit)`

    返す結果の最大数です。

- `expr(String expr)`

    結果をフィルタリングするためのブール式です。

- `outputFields(List<String> outputFields)`

    出力に含めるフィールド名のリストです。

- `vectors(List<BaseVector> vectors)`

    検索に使用するベクトルのリストです。

- `roundDecimal(int roundDecimal)`

    distance/score の丸めに使用する小数点以下の桁数です。

- `params(String params)`

    JSON 文字列として指定する追加の検索パラメーターです。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    操作の整合性レベルです。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `ignoreGrowing(boolean ignoreGrowing)`

    操作中、増加中のセグメントを無視するかどうかを指定します。

- `groupByFieldName(String groupByFieldName)`

    検索結果をグループ化するフィールド名です。

- `batchSize(long batchSize)`

    イテレーター操作のバッチサイズです。

- `rlsPrincipal(String rlsPrincipal)`

    検索イテレーターの実行主体となる行レベルセキュリティ（RLS）プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    検索イテレーターが行レベルセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値：**

*SearchIterator*

検索結果をバッチ単位で反復処理する **SearchIterator** オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.orm.iterator.SearchIterator;
import io.milvus.response.QueryResultsWrapper;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchIteratorReq;
import io.milvus.v2.service.vector.request.data.FloatVec;
import com.google.common.collect.Lists;
import com.google.gson.Gson;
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

// 2. Create a collection with an "id" field and a "vector" field with dimension 2
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.L2)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long i = 0; i < 200; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", i);
    row.add("vector", new Gson().toJsonTree(new float[]{i * 0.01f, i * 0.02f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Iterator search
List<Float> vector = Arrays.asList(0.1f, 0.2f);
SearchIterator searchIterator = client.searchIterator(SearchIteratorReq.builder()
// Strong consistency ensures the newly inserted rows are visible to this iterator.
        .collectionName("test")
        .outputFields(Lists.newArrayList("vector"))
        .batchSize(50L)
        .vectorFieldName("vector")
        .vectors(Collections.singletonList(new FloatVec(vector)))
        .expr("id > 100")
        .params("{\"range_filter\": 15.0, \"radius\": 20.0}")
        .topK(300)
        .metricType(IndexParam.MetricType.L2)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

System.out.println("SearchIteratorV1 results:");
while (true) {
    List<QueryResultsWrapper.RowRecord> res = searchIterator.next();
    if (res.isEmpty()) {
        System.out.println("Search iteration finished, close");
        searchIterator.close();
        break;
    }

    for (QueryResultsWrapper.RowRecord record : res) {
        System.out.println(record);
    }
}
```
