---
title: "getCompactionPlans() | Java"
slug: /java/java/Management-getCompactionPlans
sidebar_label: "getCompactionPlans()"
beta: false
added_since: v2.6.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "この操作は、特定の Compaction ジョブの Compaction プランを返します。どのセグメントが統合されるかを示すマージプランも含まれます。 | Java"
type: docx
token: BDNBdbEOioqnlKxRd3DcY7wRncg
sidebar_position: 23
keywords: 
  - ベクトルデータベースとは
  - ベクトルデータベースの比較
  - Faiss
  - 動画検索
  - zilliz
  - zilliz cloud
  - クラウド
  - getCompactionPlans()
  - javaV230
displayed_sidebar: javaSidebar

---

# getCompactionPlans()

この操作は、特定の Compaction ジョブの Compaction プランを返します。どのセグメントが統合されるかを示すマージプランも含まれます。

```java
public GetCompactionPlansResp getCompactionPlans(GetCompactionPlansReq request)
```

## リクエスト構文\{#request-syntax}

```java
getCompactionPlans(GetCompactionPlansReq.builder()
    .compactionID(Long compactionID)
    .build()
);
```

**ビルダーメソッド：**

- `compactionID(Long compactionID)`

    **必須**

    `compact()` から返される Compaction ジョブの ID です。

**戻り値の型：**

*GetCompactionPlansResp*

**戻り値：**

Compaction の状態とマージプランを含む **GetCompactionPlansResp** オブジェクトです。

- `getCompactionId()` (*Long*)

    Compaction の ID です。

- `getCollectionName()` (*String*)

    Compaction プランが属するコレクションの名前です。

- `getState()` (*[CompactionState](./Management-CompactionState)*)

    Compaction ジョブ全体の状態です。詳細については、[CompactionState](./Management-CompactionState) を参照してください。

- `getPlans()` (*List\<CompactionPlan\>*)

    Compaction のマージプランです。各 **CompactionPlan** の getter は次の通りです。

    - `getPlanId()` (*Long*)

        Compaction プランの ID です。

    - `getTriggerId()` (*Long*)

        Compaction トリガーの ID です。

    - `getCollectionId()` (*Long*)

        Compaction 対象のコレクションの ID です。

    - `getPartitionId()` (*Long*)

        Compaction 対象のパーティションの ID です。

    - `getChannel()` (*String*)

        セグメントが属する挿入チャネルです。

    - `getCompactionType()` (*[CompactionType](./Management-CompactionType)*)

        この Compaction のタイプです。詳細については、[CompactionType](./Management-CompactionType) を参照してください。

    - `getState()` (*[CompactionTaskState](./Management-CompactionTaskState)*)

        この Compaction プランの状態です。詳細については、[CompactionTaskState](./Management-CompactionTaskState) を参照してください。

    - `getFailureReason()` (*String*)

        このプランが失敗した理由、または空の文字列です。

    - `getTarget()` (*Long*)

        ターゲットセグメントの ID です。

    - `getTargets()` (*List\<Long\>*)

        ターゲットセグメントの ID です。サーバーが複数のターゲットを返さない場合は、`getTarget()` にフォールバックします。

    - `getSources()` (*List\<Long\>*)

        ソースセグメントの ID です。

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
