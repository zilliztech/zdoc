---
title: "pinSnapshotData() | Java"
slug: /java/java/Snapshots-pinSnapshotData
sidebar_label: "pinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会在有限时间内固定快照数据，使其在复制或检查期间不会被垃圾回收。 | Java"
type: docx
token: BBYgdwIV5onkWxxowAhcCl5rnzc
sidebar_position: 7
keywords: 
  - Faiss
  - 视频搜索
  - AI 幻觉
  - AI Agent
  - zilliz
  - zilliz cloud
  - 云
  - pinSnapshotData()
  - javaV230
displayed_sidebar: javaSidebar

---

# pinSnapshotData()

此操作会在有限时间内固定快照数据，使其在复制或检查期间不会被垃圾回收。

```java
public PinSnapshotDataResp pinSnapshotData(PinSnapshotDataReq request)
```

## 请求语法\{#request-syntax}

```java
pinSnapshotData(PinSnapshotDataReq.builder()
    .snapshotName(String snapshotName)
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .ttlSeconds(Long ttlSeconds)
    .build()
)
```

**构建器方法：**

- `snapshotName(String snapshotName)`

    快照的名称。

- `databaseName(String databaseName)`

    包含该 Collection 的 Database 名称。如果省略，则使用当前 Database。

- `collectionName(String collectionName)`

    与快照操作关联的 Collection 名称。

- `ttlSeconds(Long ttlSeconds)`

    快照数据固定的生存时间，以秒为单位。使用 `0L` 可采用服务器默认行为。

**返回类型：**

*PinSnapshotDataResp*

**返回：**

一个 **PinSnapshotDataResp** 对象，包含已固定快照数据的 pin ID。

- `getPinId()` （*Long*）

    该 pin 的 ID。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当缺少必需参数、数值参数超出范围，或服务器对此操作返回错误时，会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.snapshot.request.CreateSnapshotReq;
import io.milvus.v2.service.snapshot.request.PinSnapshotDataReq;
import io.milvus.v2.service.snapshot.response.PinSnapshotDataResp;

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
        .collectionName("book_chunks")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Create a snapshot of the collection
client.createSnapshot(CreateSnapshotReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .snapshotName("book_chunks_backup")
    .build());

// 4. Pin the snapshot data
PinSnapshotDataReq request = PinSnapshotDataReq.builder()
    .snapshotName("book_chunks_backup")
    .databaseName("default")
    .collectionName("book_chunks")
    .ttlSeconds(3600L)
    .build();

PinSnapshotDataResp response = client.pinSnapshotData(request);

// 5. Unpin the snapshot data so it can be dropped later
client.unpinSnapshotData(io.milvus.v2.service.snapshot.request.UnpinSnapshotDataReq.builder()
    .pinId(response.getPinId())
    .build());
```
