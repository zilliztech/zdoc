---
title: "queryIterator() | Java"
slug: /java/java/Vector-queryIterator
sidebar_label: "queryIterator()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、データを反復処理するクエリイテレーターを返します。 | Java"
type: docx
token: HnxQdhvGQotpwfxgo4pcviKNn4g
sidebar_position: 6
keywords: 
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - queryIterator()
  - javaV230
displayed_sidebar: javaSidebar

---

# queryIterator()

このメソッドは、データを反復処理するクエリイテレーターを返します。

```java
public QueryIterator queryIterator(QueryIteratorReq request)
```

## リクエスト構文\{#request-syntax}

```java
queryIterator(QueryIteratorReq.builder()
queryIterator(QueryIteratorReq.builder()
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .outputFields(List<String> outputFields)
    .expr(String expr)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .offset(long offset)
    .limit(long limit)
    .ignoreGrowing(boolean ignoreGrowing)
    .timezone(String timezone)
    .batchSize(long batchSize)
    .reduceStopForBest(boolean reduceStopForBest)
    .cursor(QueryIteratorCursor cursor)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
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

    クエリ対象のパーティション名のリストです。

- `outputFields(List<String> outputFields)`

    クエリ結果に含めるフィールド名のリストです。

- `expr(String expr)`

    結果をフィルタリングするためのブール式です。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    操作の整合性レベルです。詳細は、[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `offset(long offset)`

    返す前にスキップする結果の数です。

- `limit(long limit)`

    返す結果の最大数です。

- `ignoreGrowing(boolean ignoreGrowing)`

    操作中に growing セグメントを無視するかどうかです。

- `timezone(String timezone)`

    時間関連のフィルターに使用するタイムゾーン文字列です。

- `batchSize(long batchSize)`

    イテレーター操作のバッチサイズです。

- `reduceStopForBest(boolean reduceStopForBest)`

    最良の結果が見つかったときに反復処理を停止するかどうかです。

- `cursor(QueryIteratorCursor cursor)`

    ページネーションを再開するために以前にキャプチャしたカーソルです。設定すると、イテレーターは最初からやり直すのではなく、カーソルのセッションタイムスタンプと位置から処理を継続します。その場合、`offset()` は無視されます。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    パラメーター化されたフィルター用のテンプレート変数値のマップです。

- `rlsPrincipal(String rlsPrincipal)`

    クエリイテレーターの実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    クエリイテレーターが行レベルのセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値：**

*QueryIterator*

クエリ結果をバッチ単位で反復処理する **QueryIterator** オブジェクトです。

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
import io.milvus.v2.service.vector.request.QueryIteratorReq;
import io.milvus.orm.iterator.QueryIterator;
import io.milvus.response.QueryResultsWrapper;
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

// 2. Create a collection with "id", "userID", and "userAge" fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userID").dataType(DataType.Int64).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("userAge").dataType(DataType.Int64).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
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
    row.addProperty("userID", i * 100L);
    row.addProperty("userAge", 20L + i);
    row.add("vector", new Gson().toJsonTree(new float[]{i * 0.1f, i * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// 4. Create a query iterator to retrieve results in batches
QueryIterator queryIterator = client.queryIterator(QueryIteratorReq.builder()
// Strong consistency ensures the newly inserted rows are visible to this iterator.
        .collectionName("my_collection")
        .expr("userID < 3000")
        .outputFields(Arrays.asList("userID", "userAge"))
        .batchSize(100)
        .offset(0)
        .limit(10000)
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());

// 5. Iterate through all results
int counter = 0;
while (true) {
    List<QueryResultsWrapper.RowRecord> res = queryIterator.next();
    if (res.isEmpty()) {
        queryIterator.close();
        break;
    }
    for (QueryResultsWrapper.RowRecord record : res) {
        System.out.println(record);
        counter++;
    }
}
System.out.printf("%d query results returned%n", counter);
```
