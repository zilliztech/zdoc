---
title: "listImportJobs() | Java"
slug: /java/java/BulkImport-listImportJobs
sidebar_label: "listImportJobs()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "列出 Milvus 或 Zilliz Cloud 中的批量导入任务。 | Java"
type: docx
token: KZc2dLt74oh6VzxS4EYc7cEsn3d
sidebar_position: 4
keywords: 
  - Milvus 向量 Database
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - zilliz
  - zilliz cloud
  - 云
  - listImportJobs()
  - javaV230
displayed_sidebar: javaSidebar

---

# listImportJobs()

此操作会列出与指定 Collection 相关的所有现有导入任务。

```java
public static String listImportJobs(String url, BaseListImportJobsRequest request)
```

## 请求语法\{#request-syntax}

```java
bulkImport.listImportJobs(
    url,
    request
)
```

**参数：**

- **url** （*String*）

    所连接的 Milvus 实例的 Endpoint。

- **request** （*[BaseListImportRequest](./BulkImport-listImportJobs)*）

    **BaseImportRequest** 实例。

**返回类型：**

*String*

**返回：**

指定 Collection 的导入任务 ID 列表。

## BaseListImportRequest\{#baselistimportrequest}

**BaseListImportRequest** 实例由 **MilvusListImportRequest** 实现。

### MilvusListImportRequest\{#milvuslistimportrequest}

```java
MilvusListImportRequest.builder()
    .collectionName(String collectionName)
    .dbName(String dbName)
    .apiKey(String apiKey)
    .build()
```

**构建器方法：**

- `collectionName(String collectionName)`

    此操作的目标 Collection 的名称。

- `dbName(String dbName)`

    此操作的目标 Database 的名称。

- `apiKey(String apiKey)`

    身份验证凭据。对于 Milvus，使用 `userName:password`；对于 Zilliz Cloud，使用 API key。

**异常：**

- **Exception**

    当请求验证、传输或服务器执行失败时抛出。请检查异常消息，以获取确切的失败原因。

## 示例\{#example}

列出 Milvus 中某个 Collection 的导入任务。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.list.MilvusListImportJobsRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;

// 1. Set up a client and create a collection
ConnectConfig connectConfig = ConnectConfig.builder()
        .uri("YOUR_CLUSTER_ENDPOINT")
        .token("YOUR_CLUSTER_TOKEN")
        .build();

MilvusClientV2 client = new MilvusClientV2(connectConfig);
CreateCollectionReq.CollectionSchema collectionSchema = MilvusClientV2.CreateSchema();
collectionSchema.addField(AddFieldReq.builder().fieldName("id").dataType(DataType.Int64).isPrimaryKey(Boolean.TRUE).autoID(Boolean.FALSE).build());
collectionSchema.addField(AddFieldReq.builder().fieldName("vector").dataType(DataType.FloatVector).dimension(4).build());
IndexParam indexParam = IndexParam.builder()
        .fieldName("vector")
        .metricType(IndexParam.MetricType.COSINE)
        .build();
client.createCollection(CreateCollectionReq.builder()
        .collectionName("books")
        .collectionSchema(collectionSchema)
        .indexParams(Collections.singletonList(indexParam))
        .build());

// 2. List the import jobs of the collection
MilvusListImportJobsRequest request = MilvusListImportJobsRequest.builder()
    .dbName("default")
    .collectionName("books")
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.listImportJobs("YOUR_CLUSTER_ENDPOINT", request);
```
