---
title: "dropCollectionFieldProperties() | Java"
slug: /java/java/Collections-dropCollectionFieldProperties
sidebar_label: "dropCollectionFieldProperties()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、フィールドの指定されたプロパティを削除します。 | Java"
type: docx
token: DU5gdncRGoDE0exDDUXcxAOsnIi
sidebar_position: 23
keywords: 
  - ANNS
  - ベクトル検索
  - knn アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - dropCollectionFieldProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollectionFieldProperties()

この操作では、フィールドの指定されたプロパティを削除します。

```java
public void dropCollectionFieldProperties(DropCollectionFieldPropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropCollectionFieldProperties(DropCollectionFieldPropertiesReq.builder()
    .collectionName(String collectionName)
    .databaseName(String databaseName)
    .fieldName(String fieldName)
    .propertyKeys(List<String> propertyKeys)
    .build()
)
```

**ビルダーメソッド：**

- `collectionName(String collectionName)`

    既存のコレクションの名前です。

- `databaseName(String databaseName)`

    上記のコレクションが属するデータベースの名前です。

- `fieldName(String fieldName)`

    指定したコレクション内の対象フィールドの名前です。

- `propertyKeys(List<String> propertyKeys)`

    指定したフィールドから削除するプロパティの名前です。

**戻り値の型：**

*void*

**戻り値：**

なし。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.collection.request.DropCollectionFieldPropertiesReq;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection with an "id" field and a "vector" field
String collectionName = "test";
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName(collectionName)
        .collectionSchema(collectionSchema)
        .build());

// 3. Drop field properties
client.dropCollectionFieldProperties(DropCollectionFieldPropertiesReq.builder()
        .collectionName(collectionName)
        .fieldName("vector")
        .propertyKeys(Collections.singletonList("mmap.enabled"))
        .build());
```
