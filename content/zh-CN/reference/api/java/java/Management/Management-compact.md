---
title: "compact() | Java"
slug: /java/java/Management-compact
sidebar_label: "compact()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过将小 Segment 合并为大 Segment 来对 Collection 执行 Compaction。建议在向 Collection 中插入大量数据后调用此操作。 | Java"
type: docx
token: LDQsdzUJQotV2GxWGaqcFkDenuq
sidebar_position: 2
keywords: 
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - compact()
  - javaV230
displayed_sidebar: javaSidebar

---

# compact()

此操作通过将小 Segment 合并为大 Segment 来对 Collection 执行 Compaction。建议在向 Collection 中插入大量数据后调用此操作。

```java
public CompactResp compact(CompactReq request)
```

## 请求语法\{#request-syntax}

```java
compact(CompactReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .isClustering(Boolean isClustering)
    .isL0(Boolean isL0)
    .targetSize(Long targetSize)
    .targetSizeUnit(String targetSizeUnit)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `isClustering(Boolean isClustering)`

    是否执行聚类 Compaction。该值默认为 `Boolean.FALSE`。

- `isL0(Boolean isL0)`

    是否请求 L0 Compaction。该值默认为 `Boolean.FALSE`，且独立于聚类 Compaction。

- `targetSize(Long targetSize)`

    以 `targetSizeUnit` 表示的目标 Segment 大小。值为 `null` 时使用服务器默认值。

- `targetSizeUnit(String targetSizeUnit)`

    `targetSize` 的单位。支持的值为 `"b"`、`"kb"`、`"mb"`、`"gb"`、`"tb"` 和 `"pb"`。该值默认为 `"mb"`。

**返回类型：**

*CompactResp*

**返回：**

包含 Compaction ID 的 **CompactResp** 对象。

- `getCompactionID()` (*Long*)

    Compaction 的 ID。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时都会引发此异常。

## 示例\{#example}

为 Collection 启动 Compaction，并可选择配置聚类、L0 和目标大小控制。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.CompactReq;
import io.milvus.v2.service.utility.response.CompactResp;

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


// 3. Compact the collection
CompactResp response = client.compact(CompactReq.builder()
    .databaseName("default")
    .collectionName("test")
    .build());
```
