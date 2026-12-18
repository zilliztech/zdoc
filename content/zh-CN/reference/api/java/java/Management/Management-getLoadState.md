---
title: "getLoadState() | Java"
slug: /java/java/Management-getLoadState
sidebar_label: "getLoadState()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会显示指定 Collection 或 Partition 是否已加载。 | Java"
type: docx
token: UN0oddDrNoaIq2xDGCLcG9XCnob
sidebar_position: 9
keywords: 
  - 向量 Database 教程
  - 向量 Database 如何工作
  - 向量 Database 对比
  - OpenAI 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - getLoadState()
  - javaV230
displayed_sidebar: javaSidebar

---

import Admonition from '@theme/Admonition';

# getLoadState()

此操作会显示指定 Collection 或 Partition 是否已加载。

```java
public Boolean getLoadState(GetLoadStateReq request)
```

## 请求语法\{#request-syntax}

```java
getLoadState(GetLoadStateReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所属的 Database 名称。

- `collectionName(String collectionName)`

    Collection 的名称。

- `partitionName(String partitionName)`

    Partition 的名称。

**返回类型：**

*Boolean*

**返回：**

一个布尔值，指示指定的 Collection 或 Partition 的状态。

<Admonition type="info" icon="📘" title="Notes">

如果 Collection 的任意一个或全部 Partition 已加载，则该 Collection 处于已加载状态。

</Admonition>

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当指定的 Collection 或 Partition 不存在，或此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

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
