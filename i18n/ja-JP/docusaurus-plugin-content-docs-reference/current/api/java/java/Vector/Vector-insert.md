---
title: "insert() | Java"
slug: /java/java/Vector-insert
sidebar_label: "insert()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションに行を挿入します。 | Java"
type: docx
token: DKs7dzHI5oaJvlxezuAcuMVzn9c
sidebar_position: 4
keywords: 
  - Chroma と Milvus
  - Annoy ベクトル検索
  - milvus
  - Zilliz
  - zilliz
  - zilliz cloud
  - クラウド
  - insert()
  - javaV230
displayed_sidebar: javaSidebar

---

# insert()

自動 ID フィールド、関数出力フィールド、動的フィールド、および Struct 値に対する insert 時の行検証を統一します。

```java
public InsertResp insert(InsertReq request)
```

## リクエスト構文\{#request-syntax}

```java
InsertReq.builder()
    .data(data)
    .databaseName(databaseName)
    .collectionName(collectionName)
    .partitionName(partitionName)
    .rlsPrincipal(rlsPrincipal)
    .skipRls(skipRls)
    .build();
```

**ビルダーメソッド：**

- `data(List<JsonObject> data)`

    挿入する行です。フィールド名と値はコレクションスキーマに準拠している必要があります。

- `databaseName(String databaseName)`

    データベースの名前です。省略すると、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `partitionName(String partitionName)`

    対象パーティションの名前です。

- `rlsPrincipal(String rlsPrincipal)`

    insert が実行される際の RLS プリンシパルの名前です。`skipRls` が設定されている場合を除き、RLS が有効なコレクションに対するリクエストで必要です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    insert が行レベルのセキュリティを明示的にバイパスするかどうかです。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*InsertResp*

**戻り値：**

この操作の結果を含む **InsertResp** オブジェクトです。

- `getInsertCnt()` (*long*)

    挿入されたエンティティの数です。

- `getPrimaryKeys()` (*List\<Object\>*)

    挿入されたエンティティに対して生成された主キーです。

- `getCost()` (*Long*)

    insert 操作の所要時間（ミリ秒）です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    リクエストの検証、トランスポート、またはサーバーでの実行に失敗した場合にスローされます。失敗の正確な理由については、例外メッセージを確認してください。

## 例\{#example}

```java
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DropCollectionReq;
import io.milvus.v2.service.vector.request.InsertReq;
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

// 3. Insert one row
JsonObject row = new JsonObject();
row.addProperty("id", 0L);
row.add("vector", new Gson().toJsonTree(new float[]{1.0f, 2.0f}));
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(Collections.singletonList(row))
        .build());
```
