---
title: "truncateCollection() | Java"
slug: /java/java/Collections-truncateCollection
sidebar_label: "truncateCollection()"
beta: false
added_since: v2.6.16
last_modified: v2.6.16
deprecate_since: false
notebook: false
description: "この操作は、コレクションのスキーマ、インデックス、エイリアスを保持したまま、コレクションからすべてのデータを削除します。 | Java"
type: docx
token: JiLLdfLlPoKWL6xEgOAcdCU3nol
sidebar_position: 35
keywords: 
  - 自然言語処理
  - ニューラルネットワーク
  - ディープラーニング
  - ナレッジベース
  - zilliz
  - zilliz cloud
  - クラウド
  - truncateCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# truncateCollection()

この操作は、コレクションのスキーマ、インデックス、エイリアスを保持したまま、コレクションからすべてのデータを削除します。

```java
client.truncateCollection(TruncateCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
TruncateCollectionReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .build()
```

**ビルダーメソッド：**

- `collectionName(String collectionName)`

    **[必須]**

    データを削除するコレクションの名前です。

- `databaseName(String databaseName)`

    コレクションを格納しているデータベースの名前です。指定しない場合は、デフォルトのデータベースが使用されます。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    指定したコレクションが存在しないか、サーバーに到達できません。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.collection.request.TruncateCollectionReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field, a "vector" field, and a "varchar" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("varchar").dataType(DataType.VarChar).maxLength(256).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Truncate the collection
TruncateCollectionReq req = TruncateCollectionReq.builder()
    .collectionName("my_collection")
    .build();

client.truncateCollection(req);
```
