---
title: "alterCollectionProperties() | Java"
slug: /java/java/Collections-alterCollectionProperties
sidebar_label: "alterCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したコレクションのプロパティを変更します。 | Java"
type: docx
token: NzCuda5k8oJHOOxVLk0cg7HInMg
sidebar_position: 3
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトルデータベース
  - ベクトルデータベースの例
  - zilliz
  - zilliz cloud
  - クラウド
  - alterCollectionProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# alterCollectionProperties()

この操作は、指定したコレクションのプロパティを変更します。

```java
public Void alterCollectionProperties(AlterCollectionPropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
alterCollectionProperties(AlterCollectionPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .properties(Map<String, String> properties)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象のコレクションが格納されているデータベースの名前です。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `properties(Map<String, String> properties)`

    変更するプロパティとその期待値です。プロパティ値は文字列である必要があります。利用可能なデータベースプロパティは以下の通りです。

    - **コレクション.ttl.seconds**

        コレクションの有効期間（TTL）を秒単位で表します。

    - **mmap.enabled**

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

- `property(String key, String value)`

    コレクションに単一のプロパティを追加します。

**戻り値：**

*void*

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
import io.milvus.v2.service.collection.request.AlterCollectionPropertiesReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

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
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Alter the `collection.ttl.seconds` property
Map<String, String> properties = new HashMap<>();
properties.put("collection.ttl.seconds", "86400");

AlterCollectionPropertiesReq alterCollectionFieldReq = AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(properties)
        .build();
client.alterCollectionProperties(alterCollectionFieldReq);
```
