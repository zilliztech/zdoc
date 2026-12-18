---
title: "getCompactionPlans() | Java"
slug: /java/java/Management-getCompactionPlans
sidebar_label: "getCompactionPlans()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "此操作返回特定 Compaction 作业的 Compaction 计划，包括显示将合并哪些 Segment 的合并计划。 | Java"
type: docx
token: BDNBdbEOioqnlKxRd3DcY7wRncg
sidebar_position: 23
keywords: 
  - 什么是向量 Database
  - 向量 Database 比较
  - Faiss
  - 视频搜索
  - zilliz
  - zilliz cloud
  - 云
  - getCompactionPlans()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCompactionPlans()

此操作返回特定 Compaction 作业的 Compaction 计划，包括显示将合并哪些 Segment 的合并计划。

```java
public GetCompactionPlansResp getCompactionPlans(GetCompactionPlansReq request)
```

## 请求语法\{#request-syntax}

```java
getCompactionPlans(GetCompactionPlansReq.builder()
    .compactionID(Long compactionID)
    .build()
);
```

**构建器方法：**

- `compactionID(Long compactionID)`

    **[必需]**

    由 `compact()` 返回的 Compaction 作业 ID。

**返回类型：**

*GetCompactionPlansResp*

**返回：**

一个 **GetCompactionPlansResp** 对象，包含 Compaction 状态和合并计划。

- `getCompactionId()` （*Long*）

    Compaction 的 ID。

- `getCollectionName()` （*String*）

    Compaction 计划所属的 Collection 的名称。

- `getState()` （*[CompactionState](./Management-CompactionState)*）

    Compaction 作业的整体状态。请参见 [CompactionState](./Management-CompactionState)。

- `getPlans()` （*List\<CompactionPlan\>*）

    Compaction 的合并计划。每个 **CompactionPlan** 都有以下 getter：

    - `getPlanId()` （*Long*）

        此 Compaction 计划的 ID。

    - `getTriggerId()` （*Long*）

        Compaction 触发器的 ID。

    - `getCollectionId()` （*Long*）

        正在执行 Compaction 的 Collection 的 ID。

    - `getPartitionId()` （*Long*）

        正在执行 Compaction 的 Partition 的 ID。

    - `getChannel()` （*String*）

        这些 Segment 所属的插入通道。

    - `getCompactionType()` （*[CompactionType](./Management-CompactionType)*）

        此 Compaction 的类型。请参见 [CompactionType](./Management-CompactionType)。

    - `getState()` （*[CompactionTaskState](./Management-CompactionTaskState)*）

        此 Compaction 计划的状态。请参见 [CompactionTaskState](./Management-CompactionTaskState)。

    - `getFailureReason()` （*String*）

        此计划失败的原因，或空字符串。

    - `getTarget()` （*Long*）

        目标 Segment 的 ID。

    - `getTargets()` （*List\<Long\>*）

        目标 Segment 的 ID。当服务器未返回多个目标时，则回退到 `getTarget()`。

    - `getSources()` （*List\<Long\>*）

        源 Segment 的 ID。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.utility.request.CompactReq;
import io.milvus.v2.service.utility.request.GetCompactionPlansReq;
import io.milvus.v2.service.utility.response.CompactResp;
import io.milvus.v2.service.utility.response.GetCompactionPlansResp;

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


// 3. Compact a collection and get the compaction ID
CompactResp compactResp = client.compact(CompactReq.builder()
    .collectionName("test")
    .build());

// 4. Get the compaction plans
GetCompactionPlansResp plans = client.getCompactionPlans(
    GetCompactionPlansReq.builder()
        .compactionID(compactResp.getCompactionID())
        .build()
);
System.out.println(plans);
```
