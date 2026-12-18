---
title: "listSnapshots() | Java"
slug: /java/java/Snapshots-listSnapshots
sidebar_label: "listSnapshots()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出快照，并可选择将范围限定到某个 Database 和 Collection。 | Java"
type: docx
token: ZhiOdVH0uoMI0axpcYMcfhQXnkf
sidebar_position: 6
keywords: 
  - 自然语言处理 Database
  - 低成本向量 Database
  - 托管式向量 Database
  - Pinecone 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - listSnapshots()
  - javaV230
displayed_sidebar: javaSidebar

---

# listSnapshots()

此操作会列出快照，并可选择将范围限定到某个 Database 和 Collection。

```java
public ListSnapshotsResp listSnapshots(ListSnapshotsReq request)
```

## 请求语法\{#request-syntax}

```java
listSnapshots(ListSnapshotsReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    包含该 Collection 的 Database 名称。如果省略，则使用当前 Database。

- `collectionName(String collectionName)`

    与快照操作关联的 Collection 名称。

**返回类型：**

*ListSnapshotsResp*

**返回：**

一个 **ListSnapshotsResp** 对象，其中包含与请求筛选条件匹配的快照名称，并在服务器提供时包含轻量级快照摘要。

- `getSnapshots()`（*List\<String\>*）

    与请求筛选条件匹配的快照名称。

- `getSnapshotSummaries()`（*List\<SnapshotSummaryInfo\>*）

    轻量级快照摘要，按服务器提供的顺序排列（先按 `createTs` 降序，再按 `name` 升序）。每个 **SnapshotSummaryInfo** 都具有以下 getter：

    - `getName()`（*String*）

        快照的名称。

    - `getCreateTs()`（*Long*）

        快照的 Milvus 混合创建时间戳，与 `describeSnapshot()` 返回的值一致。

    - `getDescription()`（*String*）

        快照的描述。

    - `getCreateUtcTs()`（*Long*）

        从 `createTs` 中提取的物理 Unix 时间，以毫秒为单位（WAL 边界时间，而非快照完成时间）；`0` 表示未知或服务器不支持。

    当连接到仅返回快照名称的旧版服务器时，此列表为空。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当缺少必需参数、数值参数超出范围，或服务器针对此操作返回错误时，会引发此异常。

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
import io.milvus.v2.service.snapshot.request.ListSnapshotsReq;
import io.milvus.v2.service.snapshot.response.ListSnapshotsResp;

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

// 4. List the snapshots of the collection
ListSnapshotsReq request = ListSnapshotsReq.builder()
    .databaseName("default")
    .collectionName("book_chunks")
    .build();

ListSnapshotsResp response = client.listSnapshots(request);
```
