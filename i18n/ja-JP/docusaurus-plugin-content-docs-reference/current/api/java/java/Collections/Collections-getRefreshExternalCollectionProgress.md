---
title: "getRefreshExternalCollectionProgress() | Java"
slug: /java/java/Collections-getRefreshExternalCollectionProgress
sidebar_label: "getRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、以前に開始された外部コレクションのリフレッシュジョブの進捗状況と現在の状態を返します。 | Java"
type: docx
token: FzEydqTwRoajhnxZOftcKxKpndg
sidebar_position: 29
keywords: 
  - 字句検索
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - zilliz
  - zilliz cloud
  - クラウド
  - getRefreshExternalCollectionProgress()
  - javaV230
displayed_sidebar: javaSidebar

---

# getRefreshExternalCollectionProgress()

この操作は、以前に開始された外部コレクションのリフレッシュジョブの進捗状況と現在の状態を返します。

```java
public GetRefreshExternalCollectionProgressResp getRefreshExternalCollectionProgress(GetRefreshExternalCollectionProgressReq request)
```

## リクエスト構文\{#request-syntax}

```java
getRefreshExternalCollectionProgress(GetRefreshExternalCollectionProgressReq.builder()
    .jobId(long jobId)
    .build()
);
```

**ビルダーメソッド：**

- `jobId(long jobId)`

    **[必須]**

    `refreshExternalCollection()` によって返されたジョブ ID です。

**戻り値の型：**

*GetRefreshExternalCollectionProgressResp*

**戻り値：**

`getJobInfo()` を介してアクセスできる単一の **RefreshExternalCollectionJobInfo** をラップする **GetRefreshExternalCollectionProgressResp** オブジェクトです。

- `getJobInfo()` (*[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo)*)

    リフレッシュジョブの情報です。ゲッターについては、[RefreshExternalCollectionJobInfo](./Collections-RefreshExternalCollectionJobInfo) を参照してください。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.utility.request.GetRefreshExternalCollectionProgressReq;
import io.milvus.v2.service.utility.response.GetRefreshExternalCollectionProgressResp;
import io.milvus.v2.service.utility.response.RefreshExternalCollectionJobInfo;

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
        .collectionName("my_collection")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());


// 3. Get the progress of a refresh job
long jobId = 123456789L;
GetRefreshExternalCollectionProgressResp resp = client.getRefreshExternalCollectionProgress(
    GetRefreshExternalCollectionProgressReq.builder()
        .jobId(jobId)
        .build()
);
RefreshExternalCollectionJobInfo info = resp.getJobInfo();
System.out.println(info.getState() + " " + info.getProgress() + "%");
```
