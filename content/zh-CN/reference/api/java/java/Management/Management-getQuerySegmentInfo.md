---
title: "getQuerySegmentInfo() | Java"
slug: /java/java/Management-getQuerySegmentInfo
sidebar_label: "getQuerySegmentInfo()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作从查询节点获取 Collection 的持久化 Segment 信息，包括 Entity 的数量。 | Java"
type: docx
token: QuXrdxjjro2u25xZChncXfBunlO
sidebar_position: 21
keywords: 
  - 向量数据库对比
  - OpenAI 向量数据库
  - 自然语言处理 Database
  - 低成本向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - getQuerySegmentInfo()
  - javaV230
displayed_sidebar: javaSidebar

---

# getQuerySegmentInfo()

此操作从查询节点获取 Collection 的持久化 Segment 信息，包括 Entity 的数量。

```java
public GetQuerySegmentInfoResp getQuerySegmentInfo(GetQuerySegmentInfoReq request)
```

## 请求语法\{#request-syntax}

```java
getQuerySegmentInfo(GetQuerySegmentInfoReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    目标 Collection 所属的 Database 名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

**返回类型：**

*GetQuerySegmentInfoResp*

**返回：**

一个 **GetQuerySegmentInfoResp** 对象，包含指定 Collection 中已持久化 Segment 的详细信息，包括每个 Segment 中的 Entity 数量。该对象包含以下参数：

- `getSegmentInfos()`（*List&lt;QuerySegmentInfo&gt;*）

    Segment 列表，每个 Segment 由 **QuerySegmentInfo** 对象表示，该对象公开以下 getter：

    - `getCollectionName()`（*String*）

        当前 Segment 所属的 Collection 的名称。

    - `getSegmentID()`（*Long*）

        当前 Segment 的 ID。

    - `getCollectionID()`（*Long*）

        当前 Segment 所属的 Collection 的 ID。

    - `getPartitionID()`（*Long*）

        当前 Segment 所属的 Partition 的 ID。

    - `getMemSize()`（*Long*）

        当前 Segment 占用的内存大小。

    - `getNumOfRows()`（*Long*）

        当前 Segment 中的 Entity 数量。

    - `getIndexName()`（*String*）

        与当前 Segment 关联的索引名称。

    - `getIndexID()`（*Long*）

        与当前 Segment 关联的索引 ID。

    - `getState()`（*String*）

        当前 Segment 的状态。可选值包括："Growing"、"Sealed"、"Flushed"、"Flushing"、"Dropped" 和 "Importing"。

    - `getLevel()`（*String*）

        当前 Segment 的 Compaction 等级。可选值包括："Legacy"、"L0"、"L1" 和 "L2"。

    - `getNodeIDs()`（*List&lt;Long&gt;*）

        查询节点 ID 列表。

    - `getStorageVersion()`（*Long*）

        当前 Segment 的存储版本。

    - `getIsSorted()`（*Boolean*）

        当前 Segment 中的 Entity 是否已排序。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.utility.request.GetQuerySegmentInfoReq;
import io.milvus.v2.service.utility.response.GetQuerySegmentInfoResp;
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

// 4. Get segment info
GetQuerySegmentInfoResp segInfoResp = client.getQuerySegmentInfo(GetQuerySegmentInfoReq.builder()
        .collectionName("test")
        .build());
```
