---
title: "dropCollectionProperties() | Java"
slug: /java/java/Collections-dropCollectionProperties
sidebar_label: "dropCollectionProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したコレクションのプロパティをデフォルト値にリセットします。 | Java"
type: docx
token: EM0nd4Q6toGP0zx0I40cX4OmnHh
sidebar_position: 14
keywords: 
  - ディープラーニング
  - ナレッジベース
  - 自然言語処理
  - AI チャットボット
  - zilliz
  - zilliz cloud
  - クラウド
  - dropCollectionProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropCollectionProperties()

この操作は、指定したコレクションのプロパティをデフォルト値にリセットします。

```java
public Void dropCollectionProperties(DropCollectionPropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropCollectionProperties(DropCollectionPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .propertyKeys(List<String> propertyKeys)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象のコレクションが格納されているデータベースの名前です。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

- `propertyKeys(List<String> propertyKeys)`

    デフォルト値にリセットするプロパティです。指定可能なプロパティは以下の通りです。

    - **コレクション.ttl.seconds**

        コレクションの有効期間（TTL）を秒単位で表します。

    - **mmap.enabled**

        コレクション内のすべてのフィールドの生データとインデックスに対して mmap を有効にするかどうかです。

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
import io.milvus.v2.service.collection.request.DropCollectionPropertiesReq;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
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

// 3. Set the `collection.ttl.seconds` property first
Map<String, String> props = new HashMap<>();
props.put("collection.ttl.seconds", "86400");
client.alterCollectionProperties(AlterCollectionPropertiesReq.builder()
        .collectionName("test")
        .properties(props)
        .build());

// 4. Drop the `collection.ttl.seconds` property
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("collection.ttl.seconds");

DropCollectionPropertiesReq dropCollectionPropertiesReq = DropCollectionPropertiesReq.builder()
        .collectionName("test")
        .propertyKeys(propertyKeys)
        .build();

client.dropCollectionProperties(dropCollectionPropertiesReq);
```
