---
title: "getImportProgress() | Java"
slug: /java/java/BulkImport-getImportProgress
sidebar_label: "getImportProgress()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "获取 Milvus 或 Zilliz Cloud 中批量导入作业的当前状态和进度。 | Java"
type: docx
token: OFZ3dUGwmoarOBx6FHScZwwtn8f
sidebar_position: 3
keywords: 
  - 深度学习
  - 知识库
  - 自然语言处理
  - AI 聊天机器人
  - zilliz
  - zilliz cloud
  - 云
  - getImportProgress()
  - javaV230
displayed_sidebar: javaSidebar

---

# getImportProgress()

此操作会获取指定批量导入作业的进度。

```java
public static String getImportProgress(String url, BaseDescribeImportRequest request)
```

## 请求语法\{#request-syntax}

```java
bulkImport.getImportProgress(
    url,
    request
)
```

**参数：**

- **url** （*String*）

    所连接的 Milvus 实例的 Endpoint。

- **request** （*[BaseDescribeImportRequest](./BulkImport-getImportProgress)*）

    **BaseImportRequest** 实例。

**返回类型：**

*String*

**返回：**

指定导入作业的进度。

## BaseDescribeImportRequest\{#basedescribeimportrequest}

**BaseDescribeImportRequest** 实例由 **MilvusDescribeImportRequest** 实现。

### MilvusDescribeImportRequest\{#milvusdescribeimportrequest}

```java
MilvusDescribeImportRequest.builder()
    .jobId(String jobId)
    .apiKey(String apiKey)
    .build()
```

**构建器方法：**

- `jobId(String jobId)`

    现有导入作业的 ID。

- `apiKey(String apiKey)`

    身份验证凭据。对于 Milvus，请使用 `userName:password`，或使用 Zilliz Cloud API key。

**异常：**

- **Exception**

    当请求验证、传输或服务器执行失败时引发。请检查异常消息以获取确切的失败原因。

## 示例\{#example}

获取在 Milvus 中创建的作业的导入进度。

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;
import io.milvus.v2.common.DataType;
import io.milvus.v2.common.IndexParam;
import io.milvus.v2.service.collection.request.AddFieldReq;
import io.milvus.v2.service.collection.request.CreateCollectionReq;
import java.util.Arrays;
import java.util.Collections;
import io.milvus.bulkwriter.request.import_.MilvusImportRequest;
import io.milvus.bulkwriter.request.describe.MilvusDescribeImportRequest;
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

// 2. Import data files and get the job ID from the response
MilvusImportRequest importRequest = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String importResp = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", importRequest);
String jobId = new com.google.gson.JsonParser().parse(importResp).getAsJsonObject()
        .getAsJsonObject("data").get("jobId").getAsString();

// 3. Query the import progress by job ID
MilvusDescribeImportRequest request = MilvusDescribeImportRequest.builder()
    .jobId(jobId)
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.getImportProgress("YOUR_CLUSTER_ENDPOINT", request);
```
