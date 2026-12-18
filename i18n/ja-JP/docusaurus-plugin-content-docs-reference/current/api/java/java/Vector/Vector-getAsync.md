---
title: "getAsync() | Java"
slug: /java/java/Vector-getAsync
sidebar_label: "getAsync()"
beta: false
added_since: v3.0.7
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ID を指定して特定のエンティティを非同期に取得し、Future を返します。 | Java"
type: docx
token: BvuWd2mJUotj3kxXhbqczE9Zn3U
sidebar_position: 13
keywords: 
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - getAsync()
  - javaV230
displayed_sidebar: javaSidebar

---

# getAsync()

ID を指定して特定のエンティティを非同期に取得し、Future を返します。

```java
public CompletableFuture<GetResp> getAsync(GetReq request)
```

このメソッドは `get()` と同じリクエストパラメーターを使用しますが、`CompletableFuture<GetResp>` を直ちに返します。返された Future を使用して、結果を取得するか、操作が失敗した場合の異常完了を処理してください。

## リクエスト構文\{#request-syntax}

```java
CompletableFuture<GetResp> future = client.getAsync(GetReq.builder()
    .collectionName(String collectionName)
    .ids(List<Object> ids)
    .build());
```

`GetReq` ビルダーメソッドの完全なリストについては、[get()](./Vector-get) を参照してください。

**戻り値の型：**

*CompletableFuture\<GetResp\>*

**戻り値：**

1つ以上のクエリされたエンティティを表す **GetResp** オブジェクトで完了するか、操作が失敗した場合は異常完了する Future です。**GetResp** オブジェクトは、以下のゲッターを公開しています。

- `getQueryResults()` (*List\<QueryResult\>*)

    クエリ結果の行です。各 **QueryResult** には、以下のゲッターがあります。

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        その行の出力フィールド名と値です。

    - `getElementOffset()` (*Long*)

        要素レベルのクエリにおいて、構造体配列フィールド内の一致した要素のインデックスです。通常のクエリでは `null` です。

- `getSessionTs()` (*long*)

    操作に使用されるセッションタイムスタンプです。

- `getCost()` (*Long*)

    操作の所要時間（ミリ秒）です。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンされたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    操作中にスキャンされた合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    操作のキャッシュヒット率です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.GetReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.response.GetResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.Collections;
import java.util.concurrent.CompletableFuture;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection with an "id" field and a "vector" field with dimension 2
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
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

// Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
client.insert(InsertReq.builder()
        .collectionName("my_collection")
        .data(Collections.singletonList(row))
        .build());

// Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("my_collection").build());

CompletableFuture<GetResp> future = client.getAsync(GetReq.builder()
        .collectionName("my_collection")
        .ids(Collections.singletonList(0L))
        .build());
GetResp response = future.get();
```
