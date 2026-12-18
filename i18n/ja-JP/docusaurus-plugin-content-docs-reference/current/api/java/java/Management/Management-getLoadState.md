---
title: "getLoadState() | Java"
slug: /java/java/Management-getLoadState
sidebar_label: "getLoadState()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、指定されたコレクションまたはパーティションがロードされているかどうかを表示します。 | Java"
type: docx
token: UN0oddDrNoaIq2xDGCLcG9XCnob
sidebar_position: 9
keywords: 
  - ベクトルデータベースチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - OpenAI ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - getLoadState()
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# getLoadState()

この操作は、指定されたコレクションまたはパーティションがロードされているかどうかを表示します。

```java
public Boolean getLoadState(GetLoadStateReq request)
```

## リクエスト構文\{#request-syntax}

```java
getLoadState(GetLoadStateReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String databaseName)`

    対象コレクションが属するデータベースの名前です。

- `collectionName(String collectionName)`

    コレクションの名前です。

- `partitionName(String partitionName)`

    パーティションの名前です。

**戻り値の型：**

*Boolean*

**戻り値：**

指定されたコレクションまたはパーティションの状態を示す Boolean 値です。

<Admonition type="info" icon="📘" title="Notes">

コレクションは、そのパーティションのいずれかまたはすべてがロードされている場合、ロード済み状態になります。

</Admonition>

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この例外は、指定されたコレクションまたはパーティションが存在しない場合、またはこの操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.GetLoadStateReq;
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


// 3. Create an index and load the collection
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());
client.loadCollection(LoadCollectionReq.builder().collectionName("test").build());

// 4. Get load state for collection "test"
GetLoadStateReq getLoadStateReq = GetLoadStateReq.builder()
        .collectionName("test")
        .build();
Boolean resp = client.getLoadState(getLoadStateReq);
```
