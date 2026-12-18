---
title: "get() | Java"
slug: /java/java/Vector-get
sidebar_label: "get()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ID によって特定のエンティティを取得します。 | Java"
type: docx
token: Xl3QdxmFxo3MNCxWlrxc9jFbnFc
sidebar_position: 2
keywords: 
  - llm-as-a-judge
  - ハイブリッドベクトル検索
  - 動画重複排除
  - 動画類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - get()
  - javaV230
displayed_sidebar: javaSidebar

---

# get()

この操作は、ID によって特定のエンティティを取得します。

```java
public GetResp get(GetReq request)
```

## リクエスト構文\{#request-syntax}

```java
get(GetReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .clusterId(String clusterId)
    .partitionName(String partitionName)
    .partitionNames(List<String> partitionNames)
    .ids(List<Object> ids)
    .outputFields(List<String> outputFields)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .queryParams(Map<String, Object> queryParams)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションが属するデータベースの名前です。

- `collectionName(String collectionName)`

    既存のコレクションの名前です。

- `clusterId(String clusterId)`

    **非推奨。** クエリ対象のクラスターの ID です。グローバルクラスターデプロイメントに適用されます。

- `partitionName(String partitionName)`

    パーティションの名前です。

- `partitionNames(List<String> partitionNames)`

    クエリ対象のパーティション名のリストです。

- `ids(List<Object> ids)`

    特定のエンティティ ID、またはエンティティ ID のリストです。

- `outputFields(List<String> outputFields)`

    クエリ結果に含めるフィールド名のリストです。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    get 操作の整合性レベルです。詳細は [ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `queryParams(Map<String, Object> queryParams)`

    `timezone` や `time_fields` など、基盤となるクエリの追加パラメーターです。各値が `String.valueOf()` で文字列に変換できることを確認してください。例：`{"timezone": "America/Chicago"}`。

- `rlsPrincipal(String rlsPrincipal)`

    get の実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストに必要です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    get で行レベルセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*GetResp*

**戻り値：**

1つ以上のクエリされたエンティティを表す **GetResp** オブジェクトです。利用可能な場合は、操作コスト（`getCost()`）とスキャンされたバイト数のメトリクス（`getScannedRemoteBytes()`、`getScannedTotalBytes()`、`getCacheHitRatio()`）が含まれます。

- `getQueryResults()` (*List\<QueryResult\>*)

    クエリ結果の行です。各 **QueryResult** には、以下のゲッターがあります。

    - `getEntity()` (*Map&lt;String, Object&gt;*)

        その行の出力フィールド名と値です。

    - `getElementOffset()` (*Long*)

        要素レベルのクエリにおいて、構造体配列フィールド内の一致した要素のインデックスです。通常のクエリでは `null` です。

- `getSessionTs()` (*long*)

    操作に使用されるセッションタイムスタンプです。

- `getCost()` (*Long*)

    操作の時間コスト（ミリ秒単位）です。

- `getScannedRemoteBytes()` (*Long*)

    リモートストレージからスキャンされたバイト数です。

- `getScannedTotalBytes()` (*Long*)

    操作中にスキャンされた合計バイト数です。

- `getCacheHitRatio()` (*Float*)

    操作のキャッシュヒット率です。

- `getGetResults()` (*List\<QueryResult\>*)

    **非推奨。** 代わりに `getQueryResults()` を使用してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.GetReq;
import io.milvus.v2.service.vector.response.GetResp;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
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

// 3. Insert a row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(Collections.singletonList(row))
        .build());

// 4. Load the collection
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 5. Get entity with id 0
GetReq getReq = GetReq.builder()
        .collectionName("test")
        .ids(Collections.singletonList(0L))
        // Strong consistency ensures the freshly inserted row is visible to this get
        .consistencyLevel(ConsistencyLevel.STRONG)
        .build();
GetResp getResp = client.get(getReq);
```
