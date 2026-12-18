---
title: "abortImport() | Java"
slug: /java/java/BulkImport-abortImport
sidebar_label: "abortImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会中止现有的批量导入任务。 | Java"
type: docx
token: RayydoBX1oNrb0xAiOtciVyen9c
sidebar_position: 5
keywords: 
  - ANN 搜索
  - 什么是向量嵌入
  - 向量 Database 教程
  - 向量 Database 如何工作
  - zilliz
  - zilliz cloud
  - 云
  - abortImport()
  - javaV230
displayed_sidebar: javaSidebar

---

# abortImport()

中止现有的批量导入任务。

```java
public static String abortImport(String url, BaseDescribeImportRequest request)
```

## 请求语法\{#request-syntax}

```java
// include-start milvus
MilvusDescribeImportRequest.builder()
    .apiKey(apiKey)
    .jobId(jobId)
    .build();
// include-end
// include-start zilliz
CloudDescribeImportRequest.builder()
    .apiKey(apiKey)
    .clusterId(clusterId)
    .projectId(projectId)
    .regionId(regionId)
    .jobId(jobId)
    .build();
// include-end
```

### MilvusDescribeImportRequest\{#milvusdescribeimportrequest}

Milvus 部署使用 `MilvusDescribeImportRequest`。

**构建器方法：**

- `apiKey(String apiKey)`

    身份验证凭据。对于 Milvus，请使用 `userName:password`，或使用 Zilliz Cloud API key。

- `jobId(String jobId)`

    要中止的导入任务标识符。

**返回类型：**

*String*

**返回：**

由导入 Endpoint 返回的 JSON 响应正文。

**异常：**

- **Exception**

    当请求验证、传输或服务器执行失败时引发。请检查异常消息以获取确切的失败原因。

## 示例\{#example}

演示如何在 Milvus 上使用 abortImport()。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.restful.BulkImportUtils;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.describe.MilvusDescribeImportRequest;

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

// 2. Start an import job and get its job ID
MilvusImportRequest importRequest = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String importResp = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", importRequest);
String jobId = new com.google.gson.JsonParser().parse(importResp).getAsJsonObject()
        .getAsJsonObject("data").get("jobId").getAsString();


// 3. Abort the import job
String response = BulkImportUtils.abortImport("YOUR_CLUSTER_ENDPOINT",
    MilvusDescribeImportRequest.builder()
        .apiKey("YOUR_CLUSTER_TOKEN")
        .jobId(jobId)
        .build());
```
