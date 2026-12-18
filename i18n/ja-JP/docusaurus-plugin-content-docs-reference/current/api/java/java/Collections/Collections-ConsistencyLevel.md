---
title: "ConsistencyLevel | Java"
slug: /java/java/Collections-ConsistencyLevel
sidebar_label: "ConsistencyLevel"
beta: false
added_since: v2.3.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "ConsistencyLevel のインスタンスは、コレクションに対する検索およびクエリ操作の整合性レベルを設定する列挙定数です。 | Java"
type: docx
token: Q8IidbqKMopplgxSxaicS2o9nwc
sidebar_position: 5
keywords: 
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - ベクトルデータベース（オープンソース）
  - オープンソースのベクトル DB
  - zilliz
  - zilliz cloud
  - クラウド
  - ConsistencyLevel
  - javaV230
displayed_sidebar: javaSidebar

---

# ConsistencyLevel

これは、以下の定数を提供する列挙型です。
```java
public enum ConsistencyLevel
```


**定数：**

- **STRONG**

    整合性レベルを **Strong** に設定します。コード値は 0 です。

- **SESSION**

    整合性レベルを **Session** に設定します。コード値は 1 です。

- **BOUNDED**

    整合性レベルを **Bounded** に設定します。コード値は 2 です。

- **EVENTUALLY**

    整合性レベルを **Eventually** に設定します。コード値は 3 です。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.ConsistencyLevel;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN") // replace this with your token
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
client.createCollection(CreateCollectionReq.builder()
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .consistencyLevel(ConsistencyLevel.BOUNDED)
        .build());
```
