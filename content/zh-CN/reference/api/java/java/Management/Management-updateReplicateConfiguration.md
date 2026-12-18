---
title: "updateReplicateConfiguration() | Java"
slug: /java/java/Management-updateReplicateConfiguration
sidebar_label: "updateReplicateConfiguration()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会更新跨 Milvus 集群的复制配置。该操作用于通过定义集群连接和复制拓扑来配置跨集群数据复制。 | Java"
type: docx
token: EQ2LdAQqIo79HAxVl45cS8pknTe
sidebar_position: 28
keywords: 
  - 机器学习
  - RAG
  - NLP
  - 神经网络
  - zilliz
  - zilliz cloud
  - 云
  - updateReplicateConfiguration()
  - javaV230
displayed_sidebar: javaSidebar

---

# updateReplicateConfiguration()

此操作会更新跨 Milvus 集群的复制配置。该操作用于通过定义集群连接和复制拓扑来配置跨集群数据复制。

```java
public UpdateReplicateConfigurationResp updateReplicateConfiguration(UpdateReplicateConfigurationReq request)
```

## 请求语法\{#request-syntax}

```java
updateReplicateConfiguration(UpdateReplicateConfigurationReq.builder()
    .replicateConfiguration(ReplicateConfiguration config)
    .forcePromote(boolean forcePromote)
    .build()
);
```

**构建器方法：**

- `replicateConfiguration(ReplicateConfiguration config)`

    **[必需]**

    包含集群定义和拓扑的复制配置。

- `forcePromote(boolean forcePromote)`

    更新复制配置时是否请求强制提升。

**返回类型：**

*UpdateReplicateConfigurationResp*

**返回：**

一个 **UpdateReplicateConfigurationResp** 对象，用于确认复制配置已更新。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.service.cdc.request.CrossClusterTopology;
import io.milvus.v2.service.cdc.request.MilvusCluster;
import io.milvus.v2.service.cdc.request.ReplicateConfiguration;
import io.milvus.v2.service.cdc.request.UpdateReplicateConfigurationReq;
import java.util.ArrayList;
import java.util.List;

// 1. Set up a client
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);


// 2. Define the message channels to replicate
List<String> pchannelList = new ArrayList<>();
pchannelList.add("by-dev-rootcoord-dml_0_123v0");

// 3. Define source and target Milvus clusters
MilvusCluster sourceCluster = MilvusCluster.builder()
        .clusterId("upstream-cluster")
        .uri("http://192.168.1.1:19530")
        .pchannels(pchannelList)
        .build();
MilvusCluster targetCluster = MilvusCluster.builder()
        .clusterId("downstream-cluster")
        .uri("http://192.168.1.2:19530")
        .pchannels(pchannelList)
        .build();

// 4. Define cross-cluster replication topology
CrossClusterTopology topology = CrossClusterTopology.builder()
        .sourceClusterId("upstream-cluster")
        .targetClusterId("downstream-cluster")
        .build();

// 5. Build and apply replication configuration
ReplicateConfiguration configuration = ReplicateConfiguration.builder()
        .clusters(new ArrayList<MilvusCluster>() {{
            add(sourceCluster);
            add(targetCluster);
        }})
        .crossClusterTopologies(new ArrayList<CrossClusterTopology>() {{
            add(topology);
        }})
        .build();

client.updateReplicateConfiguration(
    UpdateReplicateConfigurationReq.builder()
        .replicateConfiguration(configuration)
        .build()
);
```
