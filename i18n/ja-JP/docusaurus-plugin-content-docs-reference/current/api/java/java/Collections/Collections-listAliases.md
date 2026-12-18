---
title: "listAliases() | Java"
slug: /java/java/Collections-listAliases
sidebar_label: "listAliases()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションの既存のエイリアスをすべて一覧表示します。 | Java"
type: docx
token: DqOKdIhSZoQpDWxsUeocILbXn4g
sidebar_position: 17
keywords: 
  - Milvus ベクトル DB
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - listAliases()
  - javaV230
displayed_sidebar: javaSidebar

---

# listAliases()

この操作は、特定のコレクションの既存のエイリアスをすべて一覧表示します。

```java
public ListAliasResp listAliases()
```

## リクエスト構文\{#request-syntax}

```java
MilvusClientV2.listAliases(ListAliasesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build();
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションが属するデータベースの名前です。

- `collectionName(String collectionName)`

    この操作の対象となるコレクションの名前です。

**戻り値の型：**

*ListAliasResp*

**戻り値の型：**

*ListAliasResp*

**戻り値：**

指定したコレクションのエイリアスのリストを含む **ListAliasResp** オブジェクトです。コレクションにエイリアスがない場合は、空のリストが返されます。

- `getAlias()` (*List\<String\>*)

    エイリアスを含む文字列のリストです。

- `getCollectionName()` (*String*)

    コレクションの名前です。

- `getDbName()` (*String*)

    データベースの名前です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.utility.request.CreateAliasReq;
import io.milvus.v2.service.utility.request.ListAliasesReq;
import io.milvus.v2.service.utility.response.ListAliasResp;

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
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Create an alias "test_alias" for collection "my_collection"
client.createAlias(CreateAliasReq.builder()
        .collectionName("my_collection")
        .alias("test_alias")
        .build());

// 4. List aliases
ListAliasesReq listAliasesReq = ListAliasesReq.builder()
        .collectionName("my_collection")
        .build();
ListAliasResp listAliasResp = client.listAliases(listAliasesReq);
```
