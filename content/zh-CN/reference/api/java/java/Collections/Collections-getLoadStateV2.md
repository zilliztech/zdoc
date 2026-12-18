---
title: "getLoadStateV2() | Java"
slug: /java/java/Collections-getLoadStateV2
sidebar_label: "getLoadStateV2()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作获取 Collection 或 Partition 的详细加载状态信息。当您同时需要当前加载状态和加载进度时，请使用此操作。 | Java"
type: docx
token: JEgudTxxYocs2VxLjgccpB7SnOb
sidebar_position: 43
keywords: 
  - 开源向量 Database
  - 向量 Database 示例
  - RAG 向量 Database
  - 什么是向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - getLoadStateV2()
  - javaV230
displayed_sidebar: javaSidebar

---

# getLoadStateV2()

此操作获取 Collection 或 Partition 的详细加载状态信息。当您同时需要当前加载状态和加载进度时，请使用此操作。

```java
public GetLoadStateResp getLoadStateV2(GetLoadStateReq request)
```

## 请求语法\{#request-syntax}

```java
getLoadStateV2(GetLoadStateReq.builder()
    .databaseName(String databaseName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .build());
```

**构建器方法：**

- `databaseName(String databaseName)`

    包含该 Collection 的 Database。

- `collectionName(String collectionName)`

    要检查其加载状态的 Collection。

- `partitionName(String partitionName)`

    可选的 Partition 名称。省略此参数可检查 Collection 级别的加载状态。

**返回类型：**

*GetLoadStateResp*

**返回：**

返回一个 **GetLoadStateResp** 对象，用于指示该 Collection 的加载状态。当 Collection 或 Partition 不存在时，响应会报告 `LoadStateNotExist`，而不会抛出异常。

- `getState()`（*LoadState*）

    该 Collection 的加载状态。

- `getStateName()`（*String*）

    加载状态的名称；如果未设置状态，则为 `null`。

- `getProgress()`（*Long*）

    该 Collection 的加载进度，以百分比表示。

**异常：**

- **[MilvusClientException](./Client-MilvusClientException)**

    当验证失败或服务器对此操作返回错误时，将抛出此异常。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.v2.service.collection.request.GetLoadStateReq;
import io.milvus.v2.service.collection.response.GetLoadStateResp;
import java.util.Collections;

ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);

// Create a collection named "book"
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(2).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("book")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

GetLoadStateResp resp = client.getLoadStateV2(GetLoadStateReq.builder()
        .collectionName("book")
        .build());
System.out.println(resp.getState());
System.out.println(resp.getProgress());
```
