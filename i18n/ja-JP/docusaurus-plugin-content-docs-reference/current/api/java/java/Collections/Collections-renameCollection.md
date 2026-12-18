---
title: "renameCollection() | Java"
slug: /java/java/Collections-renameCollection
sidebar_label: "renameCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は既存のコレクションの名前を変更します。 | Java"
type: docx
token: U7Ipdm0FTo8FCVxaxbZcwMygnWd
sidebar_position: 19
keywords: 
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - k 近傍アルゴリズム
  - zilliz
  - zilliz cloud
  - クラウド
  - renameCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# renameCollection()

この操作は既存のコレクションの名前を変更します。

```java
public void renameCollection(RenameCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
renameCollection(RenameCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .newCollectionName(String newCollectionName)
    .targetDbName(String targetDbName)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合は、現在のデータベースがデフォルトになります。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `newCollectionName(String newCollectionName)`

    コレクションの新しい名前です。

- `targetDbName(String targetDbName)`

    対象データベースの名前です。名前を変更したコレクションを別のデータベースへ移動する必要がある場合は、これを設定します。

**戻り値：**

*void*

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

コレクションの名前を変更し、別のデータベースへ移動することもできます。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.RenameCollectionReq;
import java.util.Collections;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection named "books"
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Rename collection "books" to "archive_books"
client.renameCollection(RenameCollectionReq.builder()
    .databaseName("default")
    .collectionName("books")
    .newCollectionName("archive_books")
    .build());
```
