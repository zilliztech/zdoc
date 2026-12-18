---
title: "searchIteratorV2() | Java"
slug: /java/java/Vector-searchIteratorV2
sidebar_label: "searchIteratorV2()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、検索結果を反復処理するためのイテレーターを作成します。検索結果に大量のデータが含まれている場合に特に便利です。 | Java"
type: docx
token: ZouQdklUsoSZEDxWkJvc90pvnmg
sidebar_position: 11
keywords: 
  - ベクトルデータベース比較
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 低コストのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - SearchIteratorV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# searchIteratorV2()

この操作は、検索結果を反復処理するためのイテレーターを作成します。検索結果に大量のデータが含まれている場合に特に便利です。

```java
public SearchIteratorV2 searchIteratorV2(SearchIteratorReqV2 request)
```

## リクエスト構文\{#request-syntax}

```java
searchIteratorV2(SearchIteratorReqV2.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .clusterId(String clusterId)
    .partitionNames(List<String> partitionNames)
    .vectorFieldName(String vectorFieldName)
    .topK(int topK)
    .limit(long limit)
    .filter(String filter)
    .outputFields(List<String> outputFields)
    .vectors(List<BaseVector> vectors)
    .roundDecimal(int roundDecimal)
    .searchParams(Map<String, Object> searchParams)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .ignoreGrowing(boolean ignoreGrowing)
    .timezone(String timezone)
    .groupByFieldName(String groupByFieldName)
    .batchSize(long batchSize)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `clusterId(String clusterId)`

    **非推奨。** リクエストレベルのクラスタールーティングは使用されなくなりました。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    対象とするパーティション名のリストです。

- `vectorFieldName(String vectorFieldName)`

    検索するベクトルフィールドの名前です。

- `metricType(IndexParam.MetricType metricType)`

    ベクトル類似度を測定するために使用するメトリクスタイプです。詳細は、[MetricType](./Management-MetricType) を参照してください。

- `topK(int topK)`

    **非推奨。** 代わりに `limit(long limit)` を使用してください。

    返す上位結果の数です。

- `limit(long limit)`

    返す結果の最大数です。

- `filter(String filter)`

    結果をフィルターするためのブール式です。

- `outputFields(List<String> outputFields)`

    出力に含めるフィールド名のリストです。

- `vectors(List<BaseVector> vectors)`

    検索に使用するベクトルのリストです。

- `roundDecimal(int roundDecimal)`

    distance/score の丸めに使用する小数点以下の桁数です。

- `searchParams(Map<String, Object> searchParams)`

    キーと値のペアとして指定する追加の検索パラメーターです。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    操作の整合性レベルです。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `ignoreGrowing(boolean ignoreGrowing)`

    操作中、増加中のセグメントを無視するかどうかを指定します。

- `timezone(String timezone)`

    時間関連のフィルターに使用するタイムゾーン文字列です。

- `groupByFieldName(String groupByFieldName)`

    検索結果をグループ化するフィールド名です。

- `batchSize(long batchSize)`

    イテレーター操作のバッチサイズです。

- `externalFilterFunc(Function\<List\<SearchResp.SearchResult\>, List\<SearchResp.SearchResult\>\> externalFilterFunc)`

    取得後に検索結果をフィルターするために適用される関数です。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    パラメーター化されたフィルター用のテンプレート変数値のマップです。

- `rlsPrincipal(String rlsPrincipal)`

    検索イテレーターの実行主体となる行レベルセキュリティ（RLS）プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    検索イテレーターが行レベルセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値：**

*SearchIteratorV2*

検索結果をバッチ単位で反復処理する **SearchIteratorV2** オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.orm.iterator.SearchIteratorV2;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.SearchIteratorReqV2;
import io.milvus.v2.service.vector.request.data.FloatVec;
import io.milvus.v2.service.vector.response.SearchResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with a "userFace" vector field and a "userAge" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userFace").dataType(DataType.FloatVector).dimension(4).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userAge").dataType(DataType.Int64).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("userFace")
        .metricType(IndexParam.MetricType.L2)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long i = 1; i <= 5; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", i);
    row.add("userFace", new Gson().toJsonTree(new float[]{i * 0.1f, i * 0.2f, i * 0.3f, i * 0.4f}));
    row.addProperty("userAge", 15L + i);
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Create a SearchIteratorV2 for paginated vector search.
// V2 is recommended over V1: 20-30% faster with better recall.
List<Float> queryVector = Arrays.asList(0.1f, 0.2f, 0.3f, 0.4f);
SearchIteratorV2 searchIterator = client.searchIteratorV2(SearchIteratorReqV2.builder()
        .collectionName("my_collection")
        .outputFields(Arrays.asList("userAge"))
        .batchSize(50)
        .vectorFieldName("userFace")
        .vectors(Collections.singletonList(new FloatVec(queryVector)))
        .filter("userAge > 10 && userAge < 20")
        .searchParams(new HashMap<>())
        .limit(120)
        .metricType(IndexParam.MetricType.L2)
        // Strong consistency ensures the newly inserted rows are visible to this searchIteratorV2.
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

// 5. Iterate through search results
int counter = 0;
while (true) {
    List<SearchResp.SearchResult> res = searchIterator.next();
    if (res.isEmpty()) {
        searchIterator.close();
        break;
    }
    for (SearchResp.SearchResult result : res) {
        System.out.println(result);
        counter++;
    }
}
System.out.printf("%d search results returned%n", counter);
```
