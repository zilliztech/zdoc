---
title: "describeReplicas() | Java"
slug: /java/java/Collections-describeReplicas
sidebar_label: "describeReplicas()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションのレプリカに関する情報を返します。 | Java"
type: docx
token: E2hHdOb5BoCYhnxR9FWcerHrnsb
sidebar_position: 22
keywords: 
  - 動画の重複排除
  - 動画の類似検索
  - ベクトル検索
  - 音声の類似検索
  - zilliz
  - zilliz cloud
  - cloud
  - describeReplicas()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeReplicas()

この操作は、特定のコレクションのレプリカに関する情報を返します。

```java
public DescribeReplicasResp describeReplicas(DescribeReplicasReq request)
```

## リクエスト構文\{#request-syntax}

```java
describeReplicas(DescribeReplicasReq.builder()
    .databaseName(String alias)
    .collectionName(String collectionName)
    .build()
)
```

**ビルダーメソッド：**

- `databaseName(String alias)`

    対象のコレクションを保持するデータベースの名前です。

- `collectionName(String collectionName)`

    対象のコレクションの名前です。

**戻り値の型：**

*DescribeReplicasResp*

**戻り値の型：**

*DescribeReplicasResp*

**戻り値：**

指定されたコレクション内のレプリカに関する詳細情報を含む DescribeReplicasResp です。

- `getReplicas()` (*List&lt;ReplicaInfo&gt;*)

    レプリカのリストです。各レプリカには、以下のゲッターが含まれます。

    - `getReplicaID()` (*Long*)

        レプリカの ID です。

    - `getCollectionID()` (*Long*)

        指定されたコレクションの ID です。

    - `getPartitionIDs()` (*List&lt;Long&gt;*)

        現在のレプリカに関連付けられているパーティションの ID です。

    - `getShardReplicas()` (*List\<ShardReplica\>*)

        現在のレプリカに関連付けられているシャードです。各シャードには、以下の情報が含まれます。

        - `getLeaderID()` (*Long*)

            リーダーシャードの ID です。

        - `getLeaderAddress()` (*String*)

            `IP:PORT` 形式のリーダーシャードのアドレスです。

        - `getChannelName()` (*String*)

            現在のシャードに関連付けられているチャネルの名前です。

        - `getNodeIDs()` (*List&lt;Long&gt;*)

            現在のシャードに関連付けられているクエリノードの ID です。

    - `getNodeIDs()` (*List&lt;Long&gt;*)

        現在のレプリカに関連付けられているクエリノードの ID です。

    - `getResourceGroupName()` (*String*)

        現在のレプリカに関連付けられているリソースグループの名前です。

    - `getNumOutboundNode()` (*Map&lt;String, Integer&gt;*)

        アウトバウンドクエリノードの数です。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中に何らかのエラーが発生すると、この例外がスローされます。

## 例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.ReplicaInfo;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.DescribeReplicasReq;
import io.milvus.v2.service.collection.response.DescribeReplicasResp;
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
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 3. Describe the replicas of the collection named "test"
DescribeReplicasReq describeReplicasReq = DescribeReplicasReq.builder()
        .collectionName("test")
        .build();
DescribeReplicasResp descReplicaResp = client.describeReplicas(describeReplicasReq);
for (ReplicaInfo replica : descReplicaResp.getReplicas()) {
    System.out.println(replica.getReplicaID());
}
```
