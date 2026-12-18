---
title: "bulkImport() | Java"
slug: /java/java/BulkImport-bulkImport
sidebar_label: "bulkImport()"
beta: false
added_since: v2.5.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "根据 Milvus 或 Zilliz Cloud 中准备好的数据文件创建批量导入任务。 | Java"
type: docx
token: HlcKdFOnpouIUjxL5hLcUU1GnFb
sidebar_position: 2
keywords: 
  - 信息检索
  - 降维
  - hnsw 算法
  - 向量相似性搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - bulkImport()
  - javaV230
displayed_sidebar: javaSidebar

---

# bulkImport()

此操作会将准备好的数据文件导入到 Milvus。要了解如何准备您的数据文件，请参见 [准备源数据](https://milvus.io/docs/prepare-source-data.md)。

```java
public static String bulkImport(String url, BaseImportRequest request)
```

## 请求语法\{#request-syntax}

```java
bulkImport.bulkImport(
    url,
    request
)
```

**参数：**

- **url** （*String*）

    所连接的 Milvus 实例的 Endpoint。

- **request** （*[BaseImportRequest](./BulkImport-bulkImport)*）

    **BaseImportRequest** 实例。

**返回类型：**

*String*

**返回：**

所创建导入任务的 ID。

## BaseImportRequest\{#baseimportrequest}

**BaseImportRequest** 实例由 **MilvusImportRequest** 实现。

### MilvusImportRequest\{#milvusimportrequest}

```java
MilvusImportRequest.builder()
    .dbName(String dbName)
    .collectionName(String collectionName)
    .partitionName(String partitionName)
    .files(List<List<String>> files)
    .apiKey(String apiKey)
    .build()
```

**构建器方法：**

- `dbName(String dbName)`

    目标 Database 的名称。该参数的值默认为 `default`。

- `collectionName(String collectionName)`

    此操作的目标集群中 Collection 的名称。

- `partitionName(String partitionName)`

    此操作的目标集群中 Partition 的名称。该值默认为 `default`。

- `files(List<List<String>> files)`

    由字符串列表组成的列表，每个字符串列表包含单个基于行的文件路径或多个基于列的文件路径。

- `apiKey(String apiKey)`

    身份验证凭据。对于 Milvus，使用 `userName:password`；对于 Zilliz Cloud，使用 API key。

- `options(Map<String, Object> options)`

    导入请求的额外选项。

- `rlsPrincipal(String rlsPrincipal)`

    导入运行时使用的 RLS 主体名称。

- `skipRls(Boolean skipRls)`

    导入是否显式绕过行级安全。

**异常：**

- **Exception**

    当请求验证、传输或服务器执行失败时抛出。请检查异常消息，以获取确切的失败原因。

## 示例\{#example}

为 Milvus 可访问的文件创建导入任务。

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

// 2. Import data files into the collection
MilvusImportRequest request = MilvusImportRequest.builder()
    .collectionName("books")
    .files(Arrays.asList(Arrays.asList("bulk_data/books.parquet")))
    .apiKey("YOUR_CLUSTER_TOKEN")
    .build();
String response = BulkImportUtils.bulkImport("YOUR_CLUSTER_ENDPOINT", request);
```
