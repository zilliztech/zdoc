---
title: "query() | Java"
slug: /java/java/Vector-query
sidebar_label: "query()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "主キーまたはフィルターでエンティティをクエリし、必要に応じて `orderByFields` による並べ替えを使用できます。 | Java"
type: docx
token: U7eQdBzB0opJOXxRUcncnRDInSf
sidebar_position: 5
keywords: 
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM のハルシネーション
  - マルチモーダル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - query()
  - javaV230
displayed_sidebar: javaSidebar

---

# query()

主キーまたはフィルターでエンティティをクエリし、必要に応じて `orderByFields` による並べ替えを使用できます。

```java
public QueryResp query(QueryReq request)
```

## リクエスト構文\{#request-syntax}

```java
// include-start milvus
QueryReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionNames(partitionNames)
    .outputFields(outputFields)
    .ids(ids)
    .filter(filter)
    .consistencyLevel(consistencyLevel)
    .offset(offset)
    .limit(limit)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .queryParams(queryParams)
    .filterTemplateValues(filterTemplateValues)
    .groupByFields(groupByFields)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
// include-start zilliz
QueryReq.builder()
    .databaseName(databaseName)
    .collectionName(collectionName)
    .clusterId(clusterId)
    .partitionNames(partitionNames)
    .outputFields(outputFields)
    .ids(ids)
    .filter(filter)
    .consistencyLevel(consistencyLevel)
    .offset(offset)
    .limit(limit)
    .ignoreGrowing(ignoreGrowing)
    .timezone(timezone)
    .orderByFields(orderByFields)
    .queryParams(queryParams)
    .filterTemplateValues(filterTemplateValues)
    .groupByFields(groupByFields)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
// include-end
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。省略した場合、現在のデータベースがデフォルトになります。

- `clusterId(String clusterId)`

    **非推奨。** クエリ対象のクラスターの ID です。グローバルクラスターのデプロイに適用されます。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `partitionNames(List<String> partitionNames)`

    クエリ対象のパーティションです。

- `outputFields(List<String> outputFields)`

    返される各行に含めるフィールドです。

- `ids(List<Object> ids)`

    クエリ対象の主キー値です。

- `filter(String filter)`

    スカラー型のフィルタリング式です。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    クエリの一貫性レベルです。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `offset(long offset)`

    スキップする一致行の数です。

- `limit(long limit)`

    返す行の最大数です。

- `ignoreGrowing(boolean ignoreGrowing)`

    増加中のセグメントを無視するかどうかを指定します。

- `timezone(String timezone)`

    時間表現を解釈するために使用するタイムゾーンです。

- `orderByFields(List<OrderByField> orderByFields)`

    一致した行を並べ替えるために使用するスカラーフィールドと方向です。

- `queryParams(Map<String, Object> queryParams)`

    追加のクエリパラメーターです。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    フィルター式内のプレースホルダーに代入される値です。

- `groupByFields(List<String> groupByFields)`

    クエリ結果をグループ化する基準となるスカラーフィールドです。設定すると、クエリは指定したフィールド値の一意の組み合わせごとに 1 行を返し、`outputFields` 内の集計式（`count(*)`、`count(<f>)`、`min(<f>)`、`max(<f>)`、`sum(<f>)`、`avg(<f>)`）はグループごとに計算されます。グループ化キーとしてサポートされるフィールド型は Int8、Int16、Int32、Int64、VarChar、Timestamptz です。Float、Double、ベクトル、JSON、Array の各フィールドでグループ化するとエラーが返されます。

- `rlsPrincipal(String rlsPrincipal)`

    クエリの実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストでは必須です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    クエリが行レベルのセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*QueryResp*

**戻り値：**

`orderByFields` が指定されている場合、その順序に従って並べ替えられたクエリ結果の行と、実行メトリクスを含む **QueryResp** オブジェクトです。

- `getQueryResults()` (*List\<QueryResult\>*)

    クエリ結果の行です。各 **QueryResult** には、以下のゲッターがあります。

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        その行の出力フィールド名と値です。

    - `getElementOffset()` (*Long*)

        要素レベルのクエリにおいて、構造体配列フィールド内の一致した要素のインデックスです。通常のクエリでは `null` です。

- `getSessionTs()` (*long*)

    クエリに使用されるセッションタイムスタンプです。

- `getCost()` (*Long*)

    クエリ操作の時間コスト（ミリ秒単位）です。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンされたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    クエリ中にスキャンされた合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    クエリのキャッシュヒット率です。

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
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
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
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert data
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 10; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());

// 4. Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// Strong consistency ensures the newly inserted rows are visible to this query.
// 5. Query by filter "id < 10"
QueryReq queryReq = QueryReq.builder()
        .collectionName("test")
        .filter("id < 10")
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
QueryResp queryResp = client.query(queryReq);
for (QueryResp.QueryResult result : queryResp.getQueryResults()) {
    System.out.println(result.getEntity());
}
```
