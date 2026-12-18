---
title: "batchDescribeCollection() | Java"
slug: /java/java/Collections-batchDescribeCollection
sidebar_label: "batchDescribeCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、複数のコレクションの説明を一括で取得します。 | Java"
type: docx
token: B4CpdqvN7oZy3zxB9fscTAG8n7E
sidebar_position: 30
keywords: 
  - 自然言語処理データベース
  - 低コストのベクトルデータベース
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - batchDescribeCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# batchDescribeCollection()

この操作は、複数のコレクションの説明を一括で取得します。

```java
public List<DescribeCollectionResp> batchDescribeCollection(BatchDescribeCollectionReq request)
```

## リクエスト構文\{#request-syntax}

```java
batchDescribeCollection(BatchDescribeCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionNames(List<String> collectionNames)
    .collectionIds(List<Long> collectionIds)
    .build()
);
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    データベースの名前です。指定しない場合、現在のデータベースがデフォルトになります。

- `collectionNames(List<String> collectionNames)`

    一括で説明を取得するコレクション名のリストです。

- `collectionIds(List<Long> collectionIds)`

    一括で説明を取得するコレクション ID のリストです。

**戻り値の型：**

*List\<DescribeCollectionResp\>*

**戻り値：**

要求されたコレクションごとに **DescribeCollectionResp** オブジェクトを 1つずつ含むリストです。各 **DescribeCollectionResp** のフィールドについては、[describeCollection](./Collections-describeCollection) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生した場合、この例外がスローされます。

## 例\{#example}

名前または ID で選択された複数のコレクションのメタデータを返します。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.BatchDescribeCollectionReq;
import io.milvus.v2.service.collection.response.DescribeCollectionResp;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// 2. Create two collections
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
for (String name : Arrays.asList("books", "articles")) {
    client.createCollection(CreateCollectionReq.builder()
            .collectionName(name)
            .collectionSchema(collectionSchema)
            .indexParams(Collections.singletonList(indexParam))
            .build());
}

// 3. Batch describe the collections
List<DescribeCollectionResp> collections = client.batchDescribeCollection(
    BatchDescribeCollectionReq.builder()
        .databaseName("default")
        .collectionNames(Arrays.asList("books", "articles"))
        .build());
```
