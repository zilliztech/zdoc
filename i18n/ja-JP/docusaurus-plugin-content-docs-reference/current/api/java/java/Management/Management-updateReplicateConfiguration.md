---
title: "updateReplicateConfiguration() | Java"
slug: /java/java/Management-updateReplicateConfiguration
sidebar_label: "updateReplicateConfiguration()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、複数の Milvus クラスターにわたるレプリケーション構成を更新します。この操作は、クラスター接続とレプリケーショントポロジーを定義することで、クラスター間のデータレプリケーションを構成するために使用します。 | Java"
type: docx
token: EQ2LdAQqIo79HAxVl45cS8pknTe
sidebar_position: 28
keywords: 
  - 機械学習
  - RAG
  - NLP
  - ニューラルネットワーク
  - zilliz
  - zilliz cloud
  - クラウド
  - updateReplicateConfiguration()
  - javaV230
displayed_sidebar: javaSidebar

---

# updateReplicateConfiguration()

この操作は、複数の Milvus クラスターにわたるレプリケーション構成を更新します。この操作は、クラスター接続とレプリケーショントポロジーを定義することで、クラスター間のデータレプリケーションを構成するために使用します。

```java
public UpdateReplicateConfigurationResp updateReplicateConfiguration(UpdateReplicateConfigurationReq request)
```

## リクエスト構文\{#request-syntax}

```java
updateReplicateConfiguration(UpdateReplicateConfigurationReq.builder()
    .replicateConfiguration(ReplicateConfiguration config)
    .forcePromote(boolean forcePromote)
    .build()
);
```

**ビルダーメソッド：**

- `replicateConfiguration(ReplicateConfiguration config)`

    **[必須]**

    クラスター定義とトポロジーを含むレプリケーション構成です。

- `forcePromote(boolean forcePromote)`

    レプリケーション構成の更新時に強制昇格を要求するかどうかを指定します。

**戻り値の型：**

*UpdateReplicateConfigurationResp*

**戻り値：**

レプリケーション構成が更新されたことを確認する **UpdateReplicateConfigurationResp** オブジェクトです。

**例外：**

- **[MilvusClientException](./Client-MilvusClientException)**

    この操作中にエラーが発生した場合、この例外がスローされます。

## 例\{#example}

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
