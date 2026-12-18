---
title: "getCompactionState() | Java"
slug: /java/java/Management-getCompactionState
sidebar_label: "getCompactionState()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation gets the state of a specific compact operation. | Java"
type: docx
token: A2Vpd1kXsoF5uexKYb8ckcGMnWe
sidebar_position: 8
keywords: 
  - llm hallucinations
  - hybrid search
  - lexical search
  - nearest neighbor search
  - zilliz
  - zilliz cloud
  - cloud
  - getCompactionState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCompactionState()

This operation gets the state of a specific compact operation.

```java
public GetCompactionStateResp getCompactionState(GetCompactionStateReq request)
```

## Request Syntax\{#request-syntax}

```java
getCompactionState(GetCompactionStateReq.builder()
    .compactionID(Long compactionID)
    .build();
)
```

**BUILDER METHODS:**

- `compactionID(Long compactionID)`

    **[REQUIRED]**

    The ID of a compact operation, which is returned by a `compact()` call.

**RETURN TYPE:**

*GetCompactionStateResp*

**RETURNS:**

A **GetCompactionStateResp** instance, which comprises the following parameters:

- `getState()` (*[CompactionState](./Management-CompactionState)*)

    The current state of the specified compact operation. See [CompactionState](./Management-CompactionState) for the possible values.

- `getExecutingPlanNo()` (*Long*)

    The ID of the corresponding execution plan.

- `getTimeoutPlanNo()` (*Long*)

    The ID of the timeout plan.

- `getCompletedPlanNo()` (*Long*)

    The ID of the completed plan.

**EXCEPTIONS:**

- **[MilvusClientException](./Client-MilvusClientException)**

    This exception will be raised when any error occurs during this operation.

## Example\{#example}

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
