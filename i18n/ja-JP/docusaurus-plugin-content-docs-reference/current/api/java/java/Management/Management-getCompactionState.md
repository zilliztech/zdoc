---
title: "getCompactionState() | Java"
slug: /java/java/Management-getCompactionState
sidebar_label: "getCompactionState()"
beta: false
added_since: v2.4.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定の Compaction 操作の状態を取得します。 | Java"
type: docx
token: A2Vpd1kXsoF5uexKYb8ckcGMnWe
sidebar_position: 8
keywords: 
  - LLM ハルシネーション
  - ハイブリッド検索
  - 字句検索
  - 最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getCompactionState()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCompactionState()

この操作は、特定の Compaction 操作の状態を取得します。

```java
public GetCompactionStateResp getCompactionState(GetCompactionStateReq request)
```

## リクエスト構文\{#request-syntax}

```java
getCompactionState(GetCompactionStateReq.builder()
    .compactionID(Long compactionID)
    .build();
)
```

**ビルダーメソッド：**

- `compactionID(Long compactionID)`

    **必須**

    `compact()` の呼び出しによって返される Compaction 操作の ID です。

**戻り値の型：**

*GetCompactionStateResp*

**戻り値：**

以下のパラメーターで構成される **GetCompactionStateResp** インスタンスです。

- `getState()` (*[CompactionState](./Management-CompactionState)*)

    指定された Compaction 操作の現在の状態です。指定できる値については、[CompactionState](./Management-CompactionState) を参照してください。

- `getExecutingPlanNo()` (*Long*)

    対応する実行プランの ID です。

- `getTimeoutPlanNo()` (*Long*)

    タイムアウトプランの ID です。

- `getCompletedPlanNo()` (*Long*)

    完了したプランの ID です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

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
