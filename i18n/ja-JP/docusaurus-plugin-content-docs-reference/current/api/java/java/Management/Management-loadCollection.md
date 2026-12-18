---
title: "loadCollection() | Java"
slug: /java/java/Management-loadCollection
sidebar_label: "loadCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションのデータをメモリにロードします。 | Java"
type: docx
token: EHnydLjdkoNJCUxSM4ocd6Cfnrb
sidebar_position: 13
keywords: 
  - Milvus ベクトルデータベース
  - Milvus DB
  - Milvus ベクトル DB
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - クラウド
  - loadCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# loadCollection()

この操作は、特定のコレクションのデータをメモリにロードします。

```java
public void loadCollection(LoadCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
loadCollection(LoadCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .numReplicas(Integer numReplicas)
    .async(Boolean async)
    .sync(Boolean sync)
    .timeout(Long timeout)
    .refresh(Boolean refresh)
    .loadFields(List<String> loadFields)
    .skipLoadDynamicField(Boolean skipLoadDynamicField)
    .resourceGroups(List<String> resourceGroups)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `numReplicas(Integer numReplicas)`

    ロードするレプリカ数です。デフォルトは `1` です。

- `async(Boolean async)`

    **非推奨です。** 操作を非同期で実行するかどうかを指定します。デフォルトは `Boolean.FALSE` です。

- `sync(Boolean sync)`

    操作が完了するまで同期的に待機するかどうかを指定します。デフォルトは `Boolean.TRUE` です。

- `timeout(Long timeout)`

    タイムアウト時間（ミリ秒）です。デフォルトは `60000L` です。

- `refresh(Boolean refresh)`

    新しいフィールドを含めるためにロードをリフレッシュするかどうかを指定します。デフォルトは `Boolean.FALSE` です。

- `loadFields(List<String> loadFields)`

    ロードする特定のフィールド名のリストです。デフォルトは `new ArrayList<>()` です。

- `skipLoadDynamicField(Boolean skipLoadDynamicField)`

    動的フィールドのロードをスキップするかどうかを指定します。デフォルトは `Boolean.FALSE` です。

- `resourceGroups(List<String> resourceGroups)`

    負荷分散用のリソースグループ名のリストです。デフォルトは `new ArrayList<>()` です。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Create an index for the field "vector" (required before loading)
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. Load collection "test"
LoadCollectionReq loadCollectionReq = LoadCollectionReq.builder()
        .collectionName("test")
        .build();
client.loadCollection(loadCollectionReq);
```
