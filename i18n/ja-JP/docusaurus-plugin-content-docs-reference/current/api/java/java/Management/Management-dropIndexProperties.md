---
title: "dropIndexProperties() | Java"
slug: /java/java/Management-dropIndexProperties
sidebar_label: "dropIndexProperties()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定したインデックスプロパティをデフォルト値にリセットします。 | Java"
type: docx
token: NQSXdTousodlN4xy1WZc7Nc8n2e
sidebar_position: 6
keywords: 
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースとは何か
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - dropIndexProperties()
  - javaV230
displayed_sidebar: javaSidebar

---

# dropIndexProperties()

この操作は、指定したインデックスプロパティをデフォルト値にリセットします。

```java
public Void dropIndexProperties(DropIndexPropertiesReq request)
```

## リクエスト構文\{#request-syntax}

```java
dropIndexProperties(DropIndexPropertiesReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .indexName(String indexName)
    .propertyKeys(List<String> propertyKeys)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションを保持するデータベースの名前です。

- `collectionName(String collectionName)`

    対象コレクションの名前です。

- `indexName(String indexName)`

    対象インデックスの名前です。

- `propertyKeys(List<String> propertyKeys)`

    削除するプロパティです。プロパティ値は文字列である必要があります。利用可能なデータベースプロパティは以下の通りです。

    - **mmap.enabled**

        現在のインデックスに対して mmap を有効にするかどうかです。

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
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import java.util.Collections;
import io.milvus.v2.service.index.request.AlterIndexPropertiesReq;
import io.milvus.v2.service.index.request.DropIndexPropertiesReq;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create a collection and an index for the "vector" field
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Set the `mmap.enabled` property first
Map<String, String> props = new HashMap<>();
props.put("mmap.enabled", "true");
client.alterIndexProperties(AlterIndexPropertiesReq.builder()
        .collectionName("test")
        .indexName("vector")
        .properties(props)
        .build());

// 4. Drop the `mmap.enabled` property
List<String> propertyKeys = new ArrayList<>();
propertyKeys.add("mmap.enabled");

DropIndexPropertiesReq dropIndexPropertiesReq = DropIndexPropertiesReq.builder()
        .collectionName("test")
        .indexName("vector")
        .propertyKeys(propertyKeys)
        .build();
client.dropIndexProperties(dropIndexPropertiesReq);
```
