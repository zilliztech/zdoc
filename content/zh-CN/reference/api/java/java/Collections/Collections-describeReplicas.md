---
title: "describeReplicas() | Java"
slug: /java/java/Collections-describeReplicas
sidebar_label: "describeReplicas()"
beta: false
added_since: v2.5.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回指定 Collection 的副本信息。 | Java"
type: docx
token: E2hHdOb5BoCYhnxR9FWcerHrnsb
sidebar_position: 22
keywords: 
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - 音频相似度搜索
  - zilliz
  - zilliz cloud
  - 云
  - describeReplicas()
  - javaV230
displayed_sidebar: javaSidebar

---

# describeReplicas()

此操作返回指定 Collection 的副本信息。

```java
public DescribeReplicasResp describeReplicas(DescribeReplicasReq request)
```

## 请求语法\{#request-syntax}

```java
describeReplicas(DescribeReplicasReq.builder()
    .databaseName(String alias)
    .collectionName(String collectionName)
    .build()
)
```

**构建器方法：**

- `databaseName(String alias)`

    包含目标 Collection 的 Database 名称。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

**返回类型：**

*DescribeReplicasResp*

**返回类型：**

*DescribeReplicasResp*

**返回：**

一个 DescribeReplicasResp，包含指定 Collection 中副本的详细信息。

- `getReplicas()`（*List&lt;ReplicaInfo&gt;*）

    一个副本列表，其中每个副本包含以下 getter：

    - `getReplicaID()`（*Long*）

        副本的 ID。

    - `getCollectionID()`（*Long*）

        指定 Collection 的 ID。

    - `getPartitionIDs()`（*List&lt;Long&gt;*）

        与当前副本关联的 Partition 的 ID。

    - `getShardReplicas()`（*List\<ShardReplica\>*）

        与当前副本关联的分片。每个分片包含以下信息：

        - `getLeaderID()`（*Long*）

            分片 leader 的 ID。

        - `getLeaderAddress()`（*String*）

            分片 leader 的地址，格式为 `IP:PORT`。

        - `getChannelName()`（*String*）

            与当前分片关联的通道名称。

        - `getNodeIDs()`（*List&lt;Long&gt;*）

            与当前分片关联的查询节点 ID。

    - `getNodeIDs()`（*List&lt;Long&gt;*）

        与当前副本关联的查询节点 ID。

    - `getResourceGroupName()`（*String*）

        与当前副本关联的资源组名称。

    - `getNumOutboundNode()`（*Map&lt;String, Integer&gt;*）

        出站查询节点的数量。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    此操作期间发生任何错误时，都会引发此异常。

## 示例\{#example}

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
