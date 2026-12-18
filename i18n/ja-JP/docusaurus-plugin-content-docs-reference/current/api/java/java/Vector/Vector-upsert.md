---
title: "upsert() | Java"
slug: /java/java/Vector-upsert
sidebar_label: "upsert()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションに行をアップサートします。部分更新ではフィールド操作を適用でき、各行はコレクションスキーマに照らして検証されます。 | Java"
type: docx
token: I7UWdVnAJobbSSxSPdHc024unMe
sidebar_position: 9
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースベクトルデータベース
  - ベクトルデータベースの例
  - zilliz
  - zilliz cloud
  - クラウド
  - upsert()
  - javaV230
displayed_sidebar: javaSidebar

---

# upsert()

コレクションに行をアップサートします。部分更新ではフィールド操作を適用でき、各行はコレクションスキーマに照らして検証されます。

```java
public UpsertResp upsert(UpsertReq request)
```

## リクエスト構文\{#request-syntax}

```java
UpsertReq.builder()
    .data(data)
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionName(partitionName)
    .partialUpdate(partialUpdate)
    .fieldOps(fieldOps)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
```

**ビルダーメソッド：**

- `data(List<JsonObject> data)`

    挿入または更新する行です。部分更新の各行には、プライマリキーを含める必要があります。

- `databaseName(String databaseName)`

    データベースの名前です。省略した場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `partitionName(String partitionName)`

    対象パーティションの名前です。

- `partialUpdate(boolean partialUpdate)`

    省略したプライマリ以外のフィールドをそのまま保持するかどうかを指定します。

- `fieldOps(List<FieldPartialUpdateOp> fieldOps)`

    フィールドレベルの操作です。`ARRAY_APPEND` および `ARRAY_REMOVE` は部分更新セマンティクスを暗黙的に有効にします。各 **FieldPartialUpdateOp** には、以下のビルダーメソッドがあります：

    - `fieldName(String fieldName)`

        更新するフィールドの名前です。

    - `opType(OpType opType)`

        適用する操作です。**OpType** の値は、`REPLACE`、`ARRAY_APPEND`、`ARRAY_REMOVE`、および `PATH_REPLACE` です。

    - `path(String path)`

        `PATH_REPLACE` 操作のパスです。パスは親フィールドに対する相対パスで、`[index]` を使用して構造体要素全体を1つ置き換えるか、`[index][child]` を使用して子を1つ置き換えます。パス操作以外では設定しないでください。

- `rlsPrincipal(String rlsPrincipal)`

    アップサートの実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されている場合を除き、RLS が有効なコレクションに対するリクエストで必要です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    アップサートが行レベルのセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*UpsertResp*

**戻り値：**

この操作の結果を含む **UpsertResp** オブジェクトです。

- `getUpsertCnt()` (*long*)

    アップサートされたエンティティの数です。

- `getPrimaryKeys()` (*List\<Object\>*)

    アップサートされたエンティティのプライマリキーです。

- `getCost()` (*Long*)

    アップサート操作の所要時間（ミリ秒）です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。失敗の正確な理由については、例外メッセージを確認してください。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.request.UpsertReq;
import io.milvus.v2.service.vector.response.UpsertResp;
import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "tags" array field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("tags").dataType(DataType.Array).elementType(DataType.VarChar).maxCapacity(8).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Insert a row with a tags array
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
JsonArray tags = new JsonArray();
tags.add("fiction");
tags.add("classic");
row.add("tags", tags);
client.insert(InsertReq.builder()
        .collectionName("books")
        .data(Collections.singletonList(row))
        .build());

// 4. Upsert with a partial field update that appends to the "tags" array
List<JsonObject> rows = Collections.singletonList(row);
UpsertResp response = client.upsert(UpsertReq.builder()
    .databaseName("default")
    .collectionName("books")
    .data(rows)
    .partialUpdate(true)
    .fieldOps(Collections.singletonList(
        UpsertReq.FieldPartialUpdateOp.builder()
            .fieldName("tags")
            .opType(UpsertReq.FieldPartialUpdateOp.OpType.ARRAY_APPEND)
            .build()))
    .build());
```
