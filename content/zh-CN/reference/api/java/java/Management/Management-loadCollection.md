---
title: "loadCollection() | Java"
slug: /java/java/Management-loadCollection
sidebar_label: "loadCollection()"
beta: false
added_since: v2.3.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会将特定 Collection 的数据加载到内存中。 | Java"
type: docx
token: EHnydLjdkoNJCUxSM4ocd6Cfnrb
sidebar_position: 13
keywords: 
  - Milvus 向量 Database
  - Milvus Database
  - Milvus 向量 Database
  - Zilliz Cloud
  - zilliz
  - zilliz cloud
  - 云
  - loadCollection()
  - javaV230
displayed_sidebar: javaSidebar

---

# loadCollection()

此操作会将特定 Collection 的数据加载到内存中。

```java
public void loadCollection(LoadCollectionReq request)
```

## 请求语法\{#request-syntax}

```java
loadCollection(LoadCollectionReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .numReplicas(Integer numReplicas)
    .async(Boolean async)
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

    Database 的名称。如果未指定，则默认为当前 Database。

- `collectionName(String collectionName)`

    目标 Collection 的名称。

- `numReplicas(Integer numReplicas)`

    要加载的副本数。该值默认为 `1`。

- `async(Boolean async)`

    **已弃用。** 是否异步运行此操作。该值默认为 `Boolean.FALSE`。

- `sync(Boolean sync)`

    是否同步等待操作完成。该值默认为 `Boolean.TRUE`。

- `timeout(Long timeout)`

    超时持续时间，以毫秒为单位。该值默认为 `60000L`。

- `refresh(Boolean refresh)`

    是否刷新加载以包含新字段。该值默认为 `Boolean.FALSE`。

- `loadFields(List<String> loadFields)`

    要加载的特定字段名称列表。该值默认为 `new ArrayList<>()`。

- `skipLoadDynamicField(Boolean skipLoadDynamicField)`

    是否跳过加载动态字段。该值默认为 `Boolean.FALSE`。

- `resourceGroups(List<String> resourceGroups)`

    用于负载均衡的资源组名称列表。该值默认为 `new ArrayList<>()`。

**返回：**

*void*

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    在此操作期间发生任何错误时，将引发此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.LoadCollectionReq;
import io.milvus.v2.service.index.request.CreateIndexReq;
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
client.createCollection(CreateCollectionReq.builder()
        .collectionName("test")
        .collectionSchema(collectionSchema)
        .build());


// 3. Create an index for the field "vector" (required before loading)
IndexParam indexParam = IndexParam.builder()
        .metricType(IndexParam.MetricType.COSINE)
        .indexType(IndexParam.IndexType.AUTOINDEX)
        .fieldName("vector")
        .build();
client.createIndex(CreateIndexReq.builder()
        .collectionName("test")
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 4. Load collection "test"
LoadCollectionReq loadCollectionReq = LoadCollectionReq.builder()
        .collectionName("test")
        .build();
client.loadCollection(loadCollectionReq);
```
