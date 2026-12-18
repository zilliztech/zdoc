---
title: "getCompactionState() | Java"
slug: /java/java/Management-getCompactionState
sidebar_label: "getCompactionState()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作获取指定 Compaction 操作的状态。 | Java"
type: docx
token: A2Vpd1kXsoF5uexKYb8ckcGMnWe
sidebar_position: 8
keywords: 
  - LLM 幻觉
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - getCompactionState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCompactionState()

此操作获取指定 Compaction 操作的状态。

```java
public GetCompactionStateResp getCompactionState(GetCompactionStateReq request)
```

## 请求语法\{#request-syntax}

```java
getCompactionState(GetCompactionStateReq.builder()
    .compactionID(Long compactionID)
    .build();
)
```

**构建器方法：**

- `compactionID(Long compactionID)`

    **[必需]**

    指定 Compaction 操作的 ID，该 ID 由 `compact()` 调用返回。

**返回类型：**

*GetCompactionStateResp*

**返回：**

一个 **GetCompactionStateResp** 实例，包含以下参数：

- `getState()`（*[CompactionState](./Management-CompactionState)*）

    指定 Compaction 操作的当前状态。可能的值请参见 [CompactionState](./Management-CompactionState)。

- `getExecutingPlanNo()`（*Long*）

    对应执行计划的 ID。

- `getTimeoutPlanNo()`（*Long*）

    超时计划的 ID。

- `getCompletedPlanNo()`（*Long*）

    已完成计划的 ID。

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
import io.milvus.v2.service.utility.request.CompactReq;
import io.milvus.v2.service.utility.request.GetCompactionStateReq;
import io.milvus.v2.service.utility.response.CompactResp;
import io.milvus.v2.service.utility.response.GetCompactionStateResp;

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

// 4. Get the compaction status
client.getCompactionState(GetCompactionStateReq.builder()
    .compactionID(compactResp.getCompactionID())
    .build());
```
