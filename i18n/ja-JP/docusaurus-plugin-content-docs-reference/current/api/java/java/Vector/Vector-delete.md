---
title: "delete() | Java"
slug: /java/java/Vector-delete
sidebar_label: "delete()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ID またはブール式を使用してエンティティを削除します。 | Java"
type: docx
token: FrMNdXnZYo0oZ9xfs0xcjbVmn2c
sidebar_position: 1
keywords: 
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - 画像類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - delete()
  - javaV230
displayed_sidebar: javaSidebar

---

# delete()

この操作では、ID またはブール式を使用してエンティティを削除します。

```java
public DeleteResp delete(DeleteReq request)
```

## リクエスト構文\{#request-syntax}

```java
delete(DeleteReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .filter(String filter)
    .ids(List<Object> ids)
    .filterTemplateValues(Map<String, Object> filterTemplateValues)
    .consistencyLevel(ConsistencyLevel consistencyLevel)
    .rlsPrincipal(String rlsPrincipal)
    .skipRls(Boolean skipRls)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `partitionName(String partitionName)`

    対象のパーティションの名前です。

- `filter(String filter)`

    結果をフィルタリングするためのブール式です。

- `ids(List<Object> ids)`

    特定のエンティティを識別するための主キー値のリストです。`filter` と `ids` のうち少なくとも一方を設定する必要があります。

- `filterTemplateValues(Map<String, Object> filterTemplateValues)`

    パラメーター化されたフィルターのテンプレート変数値を示すマップです。

- `consistencyLevel(ConsistencyLevel consistencyLevel)`

    削除操作の一貫性レベルです。省略した場合は、サーバーのデフォルト値が使用されます。[ConsistencyLevel](./Collections-ConsistencyLevel) を参照してください。

- `rlsPrincipal(String rlsPrincipal)`

    削除の実行主体となる RLS プリンシパルの名前です。`skipRls` が設定されていない限り、RLS が有効なコレクションに対するリクエストに必要です。RowPolicyType を参照してください。

- `skipRls(Boolean skipRls)`

    削除で行レベルセキュリティを明示的にバイパスするかどうかを指定します。デフォルトは `null` で、サーバーのデフォルトが使用されます。

**戻り値の型：**

*DeleteResp*

**戻り値：**

削除されたエンティティの数と操作コストを含む **DeleteResp** オブジェクトです。

- `getDeleteCnt()` (*long*)

    削除されたエンティティの数です。

- `getPrimaryKeys()` (*List\<Object\>*)

    削除されたエンティティの主キーです。

- `getCost()` (*Long*)

    削除操作の時間コスト（ミリ秒単位）です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.vector.request.DeleteReq;
import io.milvus.v2.service.vector.request.InsertReq;
import io.milvus.v2.service.vector.response.DeleteResp;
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

// 3. Insert rows and load the collection
List<JsonObject> rows = new ArrayList<>();
for (long id = 0; id < 20; id++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", id);
    row.add("vector", new Gson().toJsonTree(new float[]{id * 0.1f, id * 0.2f}));
    rows.add(row);
}
client.insert(InsertReq.builder()
        .collectionName("test")
        .data(rows)
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Delete entities with filter "id > 10"
DeleteReq deleteReq = DeleteReq.builder()
        .collectionName("test")
        .filter("id > 10")
        .build();
DeleteResp deleteResp = client.delete(deleteReq);
```
