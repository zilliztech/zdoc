---
title: "optimize() | Java"
slug: /java/java/Management-optimize
sidebar_label: "optimize()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作优化 Collection 数据的物理布局，例如执行 Compaction 使 Segment 达到目标大小，或重建索引。 | Java"
type: docx
token: SxrVdEzD4oLV9MxZbuzc6ltNnKe
sidebar_position: 31
keywords: 
  - 向量 Database
  - 多模态向量 Database 检索
  - 检索增强生成
  - 大语言模型
  - Zilliz
  - Zilliz Cloud
  - 云
  - optimize()
  - javaV230
displayed_sidebar: javaSidebar

---

# optimize()

此操作优化 Collection 数据的物理布局，例如执行 Compaction 使 Segment 达到目标大小，或重建索引。

```java
public OptimizeTask optimize(OptimizeReq request)
```

## 请求语法\{#request-syntax}

```java
optimize(OptimizeReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .targetSize(String targetSize)
    .async(boolean async)
    .timeout(Long timeout)
    .build()
)
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `targetSize(String targetSize)`

    目标 Segment 大小，例如 `"512MB"` 或 `"1GB"`。值为 `null` 时使用服务器默认值。

- `async(boolean async)`

    是否在后台运行优化。当值为 `false`（默认值）时，操作会阻塞，直到优化完成。当值为 `true` 时，会立即返回一个 `OptimizeTask`。

- `timeout(Long timeout)`

    超时时间，以毫秒为单位。值为 `null` 时表示无超时限制。

**返回：**

*OptimizeTask*

一个跟踪进度并提供优化结果的 **OptimizeTask**。

### OptimizeTask\{#optimizetask}

**方法：**

- `void start()`

    启动优化任务。

- `boolean isDone()`

    返回优化是否已完成。

- `boolean isCancelled()`

    返回优化是否已取消。

- `ProgressStage getProgress()`

    返回当前进度阶段。

- `List<String> getProgressHistoryAsStrings()`

    以字符串形式返回进度历史记录。

- `boolean cancel()`

    尝试取消优化。

- `OptimizeResp getResult(Long timeoutMs)`

    阻塞直到结果可用或超时，然后返回 `OptimizeResp`。

**ProgressStage** 的取值：`INITIALIZING`、`WAITING_FOR_INDEXES`、`COMPACTING`、`WAITING_FOR_COMPACTION`、`WAITING_FOR_INDEX_REBUILD`、`REFRESHING_LOAD` 和 `CANCELLED`。

### OptimizeResp\{#optimizeresp}

**方法：**

- `String getStatus()`

    返回操作状态。

- `String getCollectionName()`

    返回优化后的 Collection 名称。

- `Long getCompactionId()`

    返回 Compaction ID。

- `String getTargetSize()`

    返回目标 Segment 大小。

- `List<String> getProgress()`

    返回进度消息。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.index.request.CreateIndexReq;
import io.milvus.v2.service.utility.OptimizeTask;
import io.milvus.v2.service.utility.request.OptimizeReq;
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


// 3. Create an index for the field "vector"
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. Optimize the collection
OptimizeTask task = client.optimize(OptimizeReq.builder()
        .collectionName("test")
        .targetSize("2048MB")
        .build());
```

## 相关操作\{#related-operations}

- [compact()](./Management-compact)

- [getCompactionState()](./Management-getCompactionState)
