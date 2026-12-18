---
title: "queryAsync() | Java"
slug: /java/java/Vector-queryAsync
sidebar_label: "queryAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクション内のエンティティを非同期でクエリし、future を返します。 | Java"
type: docx
token: PWzJdbh5ZoT8K7xo1j4cbvNsnWe
sidebar_position: 16
keywords: 
  - コンテキストウィンドウ
  - 自然言語検索
  - 類似度検索
  - マルチモーダル RAG
  - zilliz
  - zilliz cloud
  - クラウド
  - queryAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# queryAsync()

コレクション内のエンティティを非同期でクエリし、future を返します。

```java
public CompletableFuture<QueryResp> queryAsync(QueryReq request)
```

このメソッドは、`query()` と同じリクエストパラメーターを使用しますが、`CompletableFuture<QueryResp>` を直ちに返します。返された future を使用して結果を受け取るか、操作が失敗した場合の例外完了を処理してください。

## リクエスト構文\{#request-syntax}

```java
CompletableFuture<QueryResp> future = client.queryAsync(QueryReq.builder()
    .collectionName(String collectionName)
    .filter(String filter)
    .outputFields(List<String> outputFields)
    .build());
```

`QueryReq` のビルダーメソッドの完全なリストについては、[query()](./Vector-query) を参照してください。

**戻り値の型：**

*CompletableFuture\<QueryResp\>*

**戻り値：**

クエリ結果の行と実行メトリクスを含む **QueryResp** オブジェクトで完了する future です。操作が失敗した場合は、例外で完了します。**QueryResp** オブジェクトは、以下のゲッターを公開しています。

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
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import io.milvus.v2.common.ConsistencyLevel;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with "id", "vector", "name", and "age" fields
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("name").dataType(DataType.VarChar).maxLength(128).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("age").dataType(DataType.Int64).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Arrays.asList(indexParam))
        .build());

// Insert rows
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 3; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    row.addProperty("name", "name_" + id);
    row.addProperty("age", 20L + id);
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(rows)
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

// Strong consistency ensures the newly inserted rows are visible to this query.
CompletableFuture<QueryResp> future = client.queryAsync(QueryReq.builder()
        .collectionName("my_collection")
        .filter("age > 20")
        .outputFields(Arrays.asList("name", "age"))
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build());
QueryResp response = future.get();
```
