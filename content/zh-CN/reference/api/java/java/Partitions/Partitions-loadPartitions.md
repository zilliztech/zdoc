---
title: "loadPartitions() | Java"
slug: /java/java/Partitions-loadPartitions
sidebar_label: "loadPartitions()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将指定 Collection 中的 Partition 加载到内存中。 | Java"
type: docx
token: QHhAd0ObroZgicxARuKcOqEmnfb
sidebar_position: 6
keywords: 
  - RAG 向量 Database
  - 什么是向量数据库
  - 什么是向量 Database
  - 向量 Database 对比
  - Zilliz
  - Zilliz Cloud
  - 云
  - loadPartitions()
  - javaV230
displayed_sidebar: javaSidebar

---

# loadPartitions()

此操作会从内存中释放指定 Collection 中的 Partition。

```java
public void loadPartitions(LoadPartitionsReq request)
```

## 请求语法\{#request-syntax}

```java
loadPartitions(LoadPartitionsReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionNames(List<String> partitionNames)
    .numReplicas(Integer numReplicas)
    .sync(Boolean sync)
    .timeout(Long timeout)
    .refresh(Boolean refresh)
    .loadFields(List<String> loadFields)
    .skipLoadDynamicField(Boolean skipLoadDynamicField)
    .resourceGroups(List<String> resourceGroups)
    .build()
);
```

**构建器方法：**

- `databaseName(String databaseName)`

    Database 名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `partitionNames(List<String> partitionNames)`

    目标 Partition 名称列表。

- `numReplicas(Integer numReplicas)`

    要加载的副本数。

- `sync(Boolean sync)`

    是否同步等待，直到操作完成。

- `timeout(Long timeout)`

    超时时长，单位为毫秒。

- `refresh(Boolean refresh)`

    是否刷新加载以包含新字段。

- `loadFields(List<String> loadFields)`

    要加载的特定字段名称列表。

- `skipLoadDynamicField(Boolean skipLoadDynamicField)`

    是否跳过加载动态字段。

- `resourceGroups(List<String> resourceGroups)`

    用于负载均衡的资源组名称列表。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    如果此操作期间发生任何错误，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Collections;
import io.milvus.v2.service.partition.request.CreatePartitionReq;
import io.milvus.v2.service.partition.request.LoadPartitionsReq;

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


// 3. Create a partition
client.createPartition(CreatePartitionReq.builder()
        .collectionName("test")
        .partitionName("test_partition")
        .build());

// 4. Load partition in collection
LoadPartitionsReq loadPartitionsReq = LoadPartitionsReq.builder()
        .collectionName("test")
        .partitionNames(Collections.singletonList("test_partition"))
        .build();
client.loadPartitions(loadPartitionsReq);
```
